import json
import uuid
from typing import Any, Dict, Optional, Tuple

import requests
from django.utils import timezone

from .models import CpaasApiLog, CpaasConfig, CpaasTokenCache


class CpaasClientError(Exception):
    """Raised when CPaaS configuration is missing or upstream communication fails."""

    def __init__(self, message: str, status_code: int = 400, response_data: Any = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.response_data = response_data


AUTH_ENDPOINTS = {
    "ctc": "/clicktocall/AuthToken",
    "obd": "/obdcampaignapi/AuthToken",
    "schema": "/flowschema/AuthToken",
    "report": "/pullcalldetails/authenticatepullreport",
    "streaming": "/streamingapi/RequestToken",
}

SENSITIVE_KEYS = {"password", "idtoken", "token", "authorization"}


def _sanitize_payload(data: Any) -> Any:
    if isinstance(data, dict):
        cleaned = {}
        for k, v in data.items():
            if str(k).lower() in SENSITIVE_KEYS:
                cleaned[k] = "***REDACTED***"
            else:
                cleaned[k] = _sanitize_payload(v)
        return cleaned
    if isinstance(data, list):
        return [_sanitize_payload(item) for item in data]
    return data


def _extract_token_and_ttl(service: str, resp_json: Any) -> Tuple[str, int, str]:
    """Handle slight schema variations across Vi CPaaS Auth endpoints."""
    if not isinstance(resp_json, dict):
        return "", 36000, ""

    circle = str(resp_json.get("circle", "") or "")
    raw_ttl = resp_json.get("expiresIn", 36000)
    try:
        ttl = int(raw_ttl)
    except (TypeError, ValueError):
        ttl = 36000

    # Schema API sample uses "Idtoken"; CTC/OBD/Report use "idToken"
    token = resp_json.get("idToken") or resp_json.get("Idtoken") or resp_json.get("token") or ""

    # Streaming RequestToken sample returns { data: { token: ... } }
    if not token and isinstance(resp_json.get("data"), dict):
        data_obj = resp_json["data"]
        token_val = data_obj.get("token") or data_obj.get("idToken") or data_obj.get("Idtoken")
        if isinstance(token_val, dict):
            token = (
                token_val.get("idToken")
                or token_val.get("Idtoken")
                or token_val.get("token")
                or token_val.get("accessToken")
                or ""
            )
        elif isinstance(token_val, str):
            token = token_val

    # Schema text notes 10h expiry even when sample shows 86400; cap safely to <= 10h for schema/report
    if service in ("schema", "report") and ttl > 36000:
        ttl = 36000

    return str(token), max(60, ttl), circle


class CpaasClient:
    """Unified Vi/MyVi CPaaS API v1.0.211 client."""

    def __init__(self, config: Optional[CpaasConfig] = None, user=None):
        self.config = config or CpaasConfig.get_active()
        self.user = user

    @property
    def base_url(self) -> str:
        return (self.config.base_url or "https://cts.myvi.in:8443/Cpaas/api/v1").rstrip("/")

    def _log(
        self,
        service: str,
        endpoint: str,
        method: str,
        http_status: Optional[int],
        success: bool,
        request_payload: Any,
        response_payload: Any,
        error_message: str = "",
        is_mock: bool = False,
    ):
        try:
            CpaasApiLog.objects.create(
                service=service,
                endpoint=endpoint,
                method=method,
                http_status=http_status,
                success=success,
                is_mock=is_mock,
                request_payload=_sanitize_payload(request_payload if isinstance(request_payload, (dict, list)) else {"raw": str(request_payload)}),
                response_payload=_sanitize_payload(response_payload if isinstance(response_payload, (dict, list)) else {"raw": str(response_payload)}),
                error_message=error_message or "",
                user=self.user if getattr(self.user, "is_authenticated", False) else None,
            )
        except Exception:
            # Never fail an API call due to audit logging
            pass

    def _mock_response(
        self,
        service: str,
        endpoint: str,
        payload: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None,
    ) -> Tuple[int, Any]:
        payload = payload or {}
        params = params or {}

        if endpoint == AUTH_ENDPOINTS["ctc"] or endpoint == AUTH_ENDPOINTS["obd"]:
            return 200, {
                "idToken": f"mock-jwt-{service}-{uuid.uuid4().hex[:12]}",
                "expiresIn": 86400,
                "mock": True,
            }
        if endpoint == AUTH_ENDPOINTS["schema"]:
            return 200, {
                "Idtoken": f"mock-jwt-schema-{uuid.uuid4().hex[:12]}",
                "expiresIn": "86400",
                "mock": True,
            }
        if endpoint == AUTH_ENDPOINTS["report"]:
            return 200, {
                "idToken": f"mock-jwt-report-{uuid.uuid4().hex[:12]}",
                "expiresIn": 86400,
                "circle": "AP",
                "mock": True,
            }
        if endpoint == AUTH_ENDPOINTS["streaming"]:
            return 200, {
                "status": "success",
                "code": 200,
                "message": "Authentication successful",
                "data": {"token": f"mock-jwt-streaming-{uuid.uuid4().hex[:12]}"},
                "mock": True,
            }

        # CTC endpoints
        if endpoint == "/clicktocall/initiate-call":
            call_id = int(str(uuid.uuid4().int)[:8])
            req_id = int(str(uuid.uuid4().int)[:4])
            return 200, {
                "status": 1,
                "message": {
                    "RespId": 200,
                    "Response": "success",
                    "ReqId": req_id,
                    "callid": call_id,
                },
                "requestid": str(req_id),
                "mock": True,
            }
        if endpoint == "/clicktocall/HoldmusicUpload":
            return 200, "File saved!"
        if endpoint == "/clicktocall/HoldorResume":
            return 200, {"status": 1, "message": "success", "mock": True}
        if endpoint == "/clicktocall/callConference":
            return 200, {"status": 1, "message": "Conference added", "mock": True}
        if endpoint == "/clicktocall/CallDisconnection":
            return 200, {"status": 1, "message": "Call Disconnected", "mock": True}

        # OBD endpoints
        if endpoint == "/obdcampaignapi/createCampaign":
            return 200, {
                "status": 1,
                "campainKey": f"MOCK_{uuid.uuid4().hex[:14]}==",
                "campaign_Ref_ID": int(str(uuid.uuid4().int)[:6]),
                "mock": True,
            }
        if endpoint == "/obdcampaignapi/createOBDCampaign":
            return 200, {
                "status": "success",
                "campaign_ID": f"MOCK_{uuid.uuid4().hex[:16]}%3D%3D",
                "campaign_Ref_ID": int(str(uuid.uuid4().int)[:5]),
                "mock": True,
            }
        if endpoint == "/obdcampaignapi/getsampleBaseHeads":
            return 200, {"status": "success", "variables": ["msisdn", "name"], "mock": True}
        if endpoint == "/obdcampaignapi/campaignBaseLoad":
            return 200, {"data": {"rowsAffected": "1"}, "mock": True}
        if endpoint == "/obdcampaignapi/APICampaignBaseLoad":
            return 200, {"data": {"status": "success"}, "mock": True}
        if endpoint == "/obdcampaignapi/getActiveDNIList":
            dni = self.config.default_dni or "9800000010"
            return 200, {"dniList": [dni], "mock": True}
        if endpoint == "/obdcampaignapi/campaignstatus":
            return 200, {
                "data": {
                    "campaignName": f"Campaign {payload.get('campaign_ID', '')}",
                    "campaignType": "OBD Campaign (Simulated)",
                    "currentStatus": "Campaign Active",
                    "baseDetails": {"total": 0, "dialed": 0},
                    "retryInterval": "Minutes",
                    "retryWithin": 1,
                    "retryAttempts": 1,
                    "campaignCreatedTime": timezone.now().strftime("%d-%m-%Y %H:%M:%S"),
                    "campaignWindow": "09:00:00 - 21:00:00",
                    "campaignEndDate": timezone.now().strftime("%d-%m-%Y"),
                    "deletedBy": None,
                    "deletedOn": None,
                },
                "mock": True,
            }
        if endpoint in (
            "/obdcampaignapi/staticCampaignDataIngestion",
            "/obdcampaignapi/loadStaticOBDCampaignBaseEncrypted",
            "/obdcampaignapi/voiceUploadDynamic",
        ):
            return 200, {"data": {"status": "success"}, "mock": True}
        if endpoint in (
            "/obdcampaignapi/dynamicCampaignDataIngestion",
            "/obdcampaignapi/loadDynamicOBDCampaignBaseEncrypted",
        ):
            records = payload.get("Records") or []
            return 200, {"data": {"rowsAffected": len(records) if isinstance(records, list) else 1}, "mock": True}
        if endpoint == "/obdcampaignapi/instantobdCampaignDataIngestion":
            records = payload.get("Records") or []
            msisdns = [r.get("msisdn") for r in records if isinstance(r, dict) and r.get("msisdn")]
            return 200, {
                "success": True,
                "statusCode": 200,
                "message": "All Instant OBD records were successfully processed.",
                "data": {
                    "rowsAffected": len(records),
                    "successMsisdns": msisdns,
                    "failedMsisdns": [],
                },
                "mock": True,
            }
        if endpoint == "/obdcampaignapi/ModifyCampaign":
            return 200, {"data": {"status": "success"}, "mock": True}
        if endpoint == "/obdcampaignapi/StartorStop":
            return 200, {"status": 1, "message": "success", "mock": True}

        # Schema endpoints
        if endpoint == "/flowschema/schemadata":
            return 200, {"schemadata": {"status": 1, "data": []}, "mock": True}
        if endpoint == "/flowschema/loadschemavariables":
            rows = payload.get("data") or []
            return 200, {"data": {"rowsAffected": len(rows) if isinstance(rows, list) else 1}, "mock": True}

        # Pull Report endpoints
        if endpoint in ("/pullcalldetails/pullreport", "/pullcalldetails/pullreportbytimestamp"):
            return 200, {
                "report": [
                    {
                        "dni": payload.get("dni", self.config.default_dni or "9700000042"),
                        "calltype": payload.get("calltype", "1"),
                        "call_id": payload.get("call_id") or "26988056",
                        "status": "ANSWERED (Mock)",
                        "duration": 42,
                    }
                ],
                "mock": True,
            }

        # Streaming endpoints
        if endpoint == "/streamingapi/Start_Streaming":
            return 200, {
                "success": "true",
                "statusCode": 201,
                "message": f"Streaming started successfully for DNI: {payload.get('dni', '')} and Call ID: {payload.get('call_id', '')}",
                "data": {"configurationDetails": payload.get("streaming", {})},
                "mock": True,
            }
        if endpoint == "/streamingapi/Stop_Streaming":
            return 200, {
                "statusCode": 200,
                "status": 1,
                "message": f"stream stopped successfully against room id {payload.get('roomid', '')}",
                "timestamp": timezone.now().strftime("%Y-%m-%d %H:%M:%S"),
                "mock": True,
            }
        if endpoint == "/streamingapi/c2cStreamingSettings":
            return 200, {
                "status": 200,
                "message": "The stream configuration was set successfully.",
                "data": {"status": 1, "streamingtype": "websocket", "mode": "Background"},
                "timestamp": timezone.now().strftime("%Y-%m-%d %H:%M:%S"),
                "mock": True,
            }
        if endpoint == "/streamingapi/c2cStreamingControl":
            action_val = payload.get("Action", payload.get("action", 1))
            verb = "started" if str(action_val) == "1" else "stopped"
            return 200, {
                "status": 200,
                "message": f"The stream was {verb} successfully.",
                "timestamp": timezone.now().strftime("%Y-%m-%d %H:%M:%S"),
                "mock": True,
            }

        return 200, {"status": "ok", "mock": True}

    def authenticate(
        self,
        service: str,
        username: str = "",
        password: str = "",
        dni: str = "",
        force_refresh: bool = False,
    ) -> Dict[str, Any]:
        """Authenticate against the service's AuthToken endpoint and cache the JWT."""
        if service not in AUTH_ENDPOINTS:
            raise CpaasClientError(f"Unknown CPaaS service '{service}'", status_code=400)

        cfg_user, cfg_pass, cfg_dni = self.config.get_credentials(service, dni_override=dni)
        resolved_user = username or cfg_user
        resolved_pass = password or cfg_pass
        resolved_dni = dni or cfg_dni
        cache_dni = resolved_dni if service in ("report", "streaming") else ""

        if not force_refresh and not username and not password:
            cached = CpaasTokenCache.objects.filter(service=service, dni=cache_dni).first()
            if cached and cached.is_valid():
                return {
                    "token": cached.token,
                    "expires_at": cached.expires_at.isoformat(),
                    "circle": cached.circle,
                    "cached": True,
                }

        endpoint = AUTH_ENDPOINTS[service]
        auth_payload: Dict[str, Any] = {
            "username": resolved_user,
            "password": resolved_pass,
        }
        if service in ("report", "streaming"):
            if not resolved_dni and not self.config.mock_mode:
                raise CpaasClientError(
                    f"DNI is required to authenticate with CPaaS {service} API.",
                    status_code=400,
                )
            auth_payload["dni"] = resolved_dni

        if self.config.mock_mode:
            status_code, resp_data = self._mock_response(service, endpoint, auth_payload)
            token, ttl, circle = _extract_token_and_ttl(service, resp_data)
            expires_at = timezone.now() + timezone.timedelta(seconds=ttl)
            CpaasTokenCache.objects.update_or_create(
                service=service,
                dni=cache_dni,
                defaults={"token": token, "circle": circle, "expires_at": expires_at},
            )
            self._log(service, endpoint, "POST", status_code, True, auth_payload, resp_data, is_mock=True)
            return {
                "token": token,
                "expires_at": expires_at.isoformat(),
                "circle": circle,
                "raw": resp_data,
                "cached": False,
                "mock": True,
            }

        if not resolved_user or not resolved_pass:
            raise CpaasClientError(
                f"CPaaS {service.upper()} credentials are not configured. Set them in CPaaS Settings or .env (or enable Mock Mode to test).",
                status_code=400,
            )

        url = f"{self.base_url}{endpoint}"
        try:
            resp = requests.post(
                url,
                json=auth_payload,
                headers={"Content-Type": "application/json"},
                timeout=self.config.timeout_seconds,
                verify=self.config.verify_ssl,
            )
        except requests.RequestException as exc:
            self._log(service, endpoint, "POST", None, False, auth_payload, {}, error_message=str(exc))
            raise CpaasClientError(f"Failed to connect to CPaaS auth endpoint: {exc}", status_code=502)

        try:
            resp_data = resp.json()
        except ValueError:
            resp_data = {"raw": resp.text}

        if resp.status_code >= 400:
            self._log(
                service,
                endpoint,
                "POST",
                resp.status_code,
                False,
                auth_payload,
                resp_data,
                error_message=f"Auth failed with HTTP {resp.status_code}",
            )
            raise CpaasClientError(
                f"CPaaS {service.upper()} authentication failed (HTTP {resp.status_code}).",
                status_code=resp.status_code,
                response_data=resp_data,
            )

        token, ttl, circle = _extract_token_and_ttl(service, resp_data)
        if not token:
            self._log(
                service,
                endpoint,
                "POST",
                resp.status_code,
                False,
                auth_payload,
                resp_data,
                error_message="No token returned in CPaaS auth response",
            )
            raise CpaasClientError(
                "CPaaS authentication response did not contain a valid token.",
                status_code=502,
                response_data=resp_data,
            )

        expires_at = timezone.now() + timezone.timedelta(seconds=ttl)
        CpaasTokenCache.objects.update_or_create(
            service=service,
            dni=cache_dni,
            defaults={"token": token, "circle": circle, "expires_at": expires_at},
        )
        self._log(service, endpoint, "POST", resp.status_code, True, auth_payload, resp_data)
        return {
            "token": token,
            "expires_at": expires_at.isoformat(),
            "circle": circle,
            "raw": resp_data,
            "cached": False,
            "mock": False,
        }

    def request(
        self,
        service: str,
        endpoint: str,
        payload: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None,
        files: Optional[Dict[str, Any]] = None,
        form_data: Optional[Dict[str, Any]] = None,
        dni: str = "",
        auth_header: str = "",
    ) -> Tuple[int, Any]:
        """Execute an authenticated POST request to Vi CPaaS with automatic token refresh."""
        log_payload: Dict[str, Any] = {}
        if payload:
            log_payload["json"] = payload
        if form_data:
            log_payload["form_data"] = form_data
        if files:
            log_payload["files"] = {k: getattr(v[1] if isinstance(v, tuple) else v, "name", str(k)) for k, v in files.items()}
        if params:
            log_payload["params"] = params

        if self.config.mock_mode:
            status_code, resp_data = self._mock_response(service, endpoint, payload or form_data, params)
            self._log(service, endpoint, "POST", status_code, True, log_payload, resp_data, is_mock=True)
            return status_code, resp_data

        # Resolve token
        if auth_header:
            authorization_value = auth_header
        else:
            auth_info = self.authenticate(service, dni=dni)
            authorization_value = f"Bearer {auth_info['token']}"

        url = f"{self.base_url}{endpoint}"
        for attempt in range(2):
            headers = {"Authorization": authorization_value}
            if not files and form_data is None:
                headers["Content-Type"] = "application/json"

            # Rewind any file handles on retry
            if attempt > 0 and files:
                for file_val in files.values():
                    file_obj = file_val[1] if isinstance(file_val, tuple) else file_val
                    if hasattr(file_obj, "seek"):
                        file_obj.seek(0)

            try:
                resp = requests.post(
                    url,
                    json=payload if (files is None and form_data is None) else None,
                    data=form_data,
                    files=files,
                    params=params,
                    headers=headers,
                    timeout=self.config.timeout_seconds,
                    verify=self.config.verify_ssl,
                )
            except requests.RequestException as exc:
                self._log(service, endpoint, "POST", None, False, log_payload, {}, error_message=str(exc))
                raise CpaasClientError(f"CPaaS network error: {exc}", status_code=502)

            try:
                resp_data: Any = resp.json()
            except ValueError:
                # HoldmusicUpload returns plain string or JSON string "File saved!"
                resp_data = resp.text

            # Retry once with a fresh token if upstream rejects with 401/403/406
            if resp.status_code in (401, 403, 406) and attempt == 0 and not auth_header:
                auth_info = self.authenticate(service, dni=dni, force_refresh=True)
                authorization_value = f"Bearer {auth_info['token']}"
                continue

            success = 200 <= resp.status_code < 300
            self._log(
                service,
                endpoint,
                "POST",
                resp.status_code,
                success,
                log_payload,
                resp_data if isinstance(resp_data, (dict, list)) else {"message": str(resp_data)},
                error_message="" if success else f"HTTP {resp.status_code}",
            )
            return resp.status_code, resp_data

        raise CpaasClientError("CPaaS request failed after token refresh.", status_code=401)
