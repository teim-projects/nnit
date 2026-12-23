import uuid
from typing import Any, Dict

from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.permissions import HasModulePermission, IsAdminOrSubAdmin
from lead_management.models import Customer, lead_management

from .client import CpaasClient, CpaasClientError
from .models import (
    CpaasApiLog,
    CpaasCallLog,
    CpaasCampaign,
    CpaasConfig,
    CpaasWebhookEvent,
)
from .serializers import (
    ActiveDniListSerializer,
    AuthTokenRequestSerializer,
    C2CStreamingControlSerializer,
    C2CStreamingSettingsSerializer,
    CallConferenceSerializer,
    CallDisconnectionSerializer,
    CampaignDataIngestionSerializer,
    CampaignIdSerializer,
    CpaasApiLogSerializer,
    CpaasCallLogSerializer,
    CpaasCampaignSerializer,
    CpaasConfigSerializer,
    CpaasWebhookEventSerializer,
    CreateFlowCampaignSerializer,
    CreateOBDCampaignWithoutFlowSerializer,
    HoldOrResumeSerializer,
    InitiateCallSerializer,
    LoadSchemaVariablesSerializer,
    ModifyCampaignSerializer,
    PullReportByTimestampSerializer,
    PullReportSerializer,
    SUPPORTED_DYNAMIC_VOICE_LANGUAGES,
    SchemaDataSerializer,
    StartOrStopCampaignSerializer,
    StartStreamingSerializer,
    StopStreamingSerializer,
    VOICE_FILE_TYPES,
)


def _client(request) -> CpaasClient:
    return CpaasClient(user=request.user)


def _handle_cpaas_call(fn):
    try:
        return fn()
    except CpaasClientError as exc:
        return Response(
            {
                "detail": exc.message,
                "upstream_response": exc.response_data,
            },
            status=exc.status_code if 400 <= exc.status_code <= 599 else status.HTTP_502_BAD_GATEWAY,
        )


def _relay_response(upstream_status: int, data: Any, extra: Dict[str, Any] = None) -> Response:
    http_status = upstream_status if 200 <= upstream_status < 600 else 200
    if isinstance(data, dict):
        body = dict(data)
        if extra:
            body.update(extra)
        return Response(body, status=http_status)
    body = {"result": data}
    if extra:
        body.update(extra)
    return Response(body, status=http_status)


# ---------------------------------------------------------------------------
# Configuration & Test Auth
# ---------------------------------------------------------------------------

class CpaasConfigView(APIView):
    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH"):
            return [IsAuthenticated(), IsAdminOrSubAdmin()]
        return [IsAuthenticated(), HasModulePermission()]

    module_key = "cpaas"

    def get(self, request):
        config = CpaasConfig.get_active()
        serializer = CpaasConfigSerializer(config)
        return Response(serializer.data)

    def put(self, request):
        config = CpaasConfig.get_active()
        serializer = CpaasConfigSerializer(config, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def patch(self, request):
        config = CpaasConfig.get_active()
        serializer = CpaasConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class CpaasAuthTestView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request, service):
        ser = AuthTokenRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data

        def run():
            client = _client(request)
            result = client.authenticate(
                service=service,
                username=data.get("username", ""),
                password=data.get("password", ""),
                dni=data.get("dni", ""),
                force_refresh=data.get("force_refresh", True),
            )
            # Never return raw token value unnecessarily if unwanted, or return masked + expiry
            token = result.get("token", "")
            masked = f"{token[:10]}...{token[-6:]}" if len(token) > 18 else "***"
            return Response(
                {
                    "status": "authenticated",
                    "service": service,
                    "token_preview": masked,
                    "expires_at": result.get("expires_at"),
                    "circle": result.get("circle", ""),
                    "cached": result.get("cached", False),
                    "mock": result.get("mock", False),
                },
                status=status.HTTP_200_OK,
            )

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# 1. CTC API (Click-to-Call)
# ---------------------------------------------------------------------------

class CtcInitiateCallView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = InitiateCallSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data

        client = _client(request)
        cli = v.get("cli") or client.config.default_cli
        if not cli:
            return Response(
                {"cli": ["CLI number is required (provide 'cli' or set Default CLI in CPaaS Settings)."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reference_id = v.get("reference_id") or f"CRM-{uuid.uuid4().hex[:10]}"
        payload = {
            "cli": cli,
            "apartyno": v["apartyno"],
            "bpartyno": v["bpartyno"],
            "reference_id": reference_id,
            "channelflag": int(v["channelflag"]),
            "dtmfflag": int(v["dtmfflag"]),
            "recordingflag": int(v["recordingflag"]),
        }

        lead_obj = None
        customer_obj = None
        if v.get("lead_id"):
            lead_obj = get_object_or_404(lead_management, pk=v["lead_id"])
            customer_obj = lead_obj.customer
        elif v.get("customer_id"):
            customer_obj = get_object_or_404(Customer, pk=v["customer_id"])

        def run():
            upstream_status, resp_data = client.request("ctc", "/clicktocall/initiate-call", payload=payload)
            call_id = ""
            req_id = ""
            if isinstance(resp_data, dict):
                msg = resp_data.get("message")
                if isinstance(msg, dict):
                    call_id = str(msg.get("callid") or msg.get("call_id") or "")
                    req_id = str(msg.get("ReqId") or resp_data.get("requestid") or "")
                else:
                    call_id = str(resp_data.get("callid") or resp_data.get("call_id") or "")
                    req_id = str(resp_data.get("requestid") or "")

            call_status = "INITIATED" if 200 <= upstream_status < 300 else "FAILED"
            call_log = CpaasCallLog.objects.create(
                call_id=call_id,
                request_id=req_id,
                reference_id=reference_id,
                cli=cli,
                apartyno=v["apartyno"],
                bpartyno=v["bpartyno"],
                channelflag=payload["channelflag"],
                dtmfflag=payload["dtmfflag"],
                recordingflag=payload["recordingflag"],
                status=call_status,
                lead=lead_obj,
                customer=customer_obj,
                initiated_by=request.user,
                raw_response=resp_data if isinstance(resp_data, dict) else {"raw": str(resp_data)},
                notes=v.get("notes", ""),
            )
            return _relay_response(
                upstream_status,
                resp_data,
                extra={"call_log": CpaasCallLogSerializer(call_log).data},
            )

        return _handle_cpaas_call(run)


class CtcHoldMusicUploadView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded = request.FILES.get("file")
        if not uploaded:
            return Response({"file": ["Audio file is required."]}, status=status.HTTP_400_BAD_REQUEST)

        def run():
            client = _client(request)
            files = {"file": (uploaded.name, uploaded, uploaded.content_type or "application/octet-stream")}
            upstream_status, resp_data = client.request("ctc", "/clicktocall/HoldmusicUpload", files=files, form_data={})
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class CtcHoldOrResumeView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = HoldOrResumeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        cli = v.get("cli") or client.config.default_cli
        if not cli:
            return Response({"cli": ["CLI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "cli": cli,
            "call_id": str(v["call_id"]),
            "HoldorResume": str(v["HoldorResume"]),
        }

        def run():
            upstream_status, resp_data = client.request("ctc", "/clicktocall/HoldorResume", payload=payload)
            if 200 <= upstream_status < 300:
                hold = str(v["HoldorResume"]) == "1"
                CpaasCallLog.objects.filter(call_id=str(v["call_id"])).update(
                    is_on_hold=hold,
                    status="ON_HOLD" if hold else "INITIATED",
                )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class CtcCallConferenceView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CallConferenceSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        cli = v.get("cli") or client.config.default_cli
        if not cli:
            return Response({"cli": ["CLI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "cli": cli,
            "call_id": v["call_id"],
            "cparty_number": v["cparty_number"],
        }

        def run():
            upstream_status, resp_data = client.request("ctc", "/clicktocall/callConference", payload=payload)
            if 200 <= upstream_status < 300:
                CpaasCallLog.objects.filter(call_id=str(v["call_id"])).update(
                    cparty_number=v["cparty_number"],
                    is_conference=True,
                    status="CONFERENCE",
                )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class CtcCallDisconnectionView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CallDisconnectionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        cli = v.get("cli") or client.config.default_cli
        if not cli:
            return Response({"cli": ["CLI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "cli": cli,
            "call_id": v["call_id"],
        }

        def run():
            upstream_status, resp_data = client.request("ctc", "/clicktocall/CallDisconnection", payload=payload)
            if 200 <= upstream_status < 300:
                CpaasCallLog.objects.filter(call_id=str(v["call_id"])).update(
                    is_on_hold=False,
                    status="DISCONNECTED",
                )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# 2 & 3. OBD Campaign API (With Flow & Without Flow)
# ---------------------------------------------------------------------------

class ObdCreateCampaignWithFlowView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CreateFlowCampaignSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        payload = {
            "flowid": v["flowid"],
            "fromdate": v["fromdate"],
            "todate": v["todate"],
            "fromtime": v["fromtime"],
            "totime": v["totime"],
            "dialtimeout": v["dialtimeout"],
            "name": v["name"],
            "description": v["description"],
            "retryintervaltype": str(v["retryintervaltype"]),
            "retryintervalvalue": str(v["retryintervalvalue"]),
            "retrycount": str(v["retrycount"]),
        }

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request("obd", "/obdcampaignapi/createCampaign", payload=payload)
            campaign_key = ""
            ref_id = ""
            if isinstance(resp_data, dict):
                campaign_key = str(resp_data.get("campainKey") or resp_data.get("campaignKey") or resp_data.get("campaign_ID") or "")
                ref_id = str(resp_data.get("campaign_Ref_ID") or "")
            campaign = None
            if 200 <= upstream_status < 300:
                campaign = CpaasCampaign.objects.create(
                    mode="with_flow",
                    name=v["name"],
                    description=v["description"],
                    campaign_key=campaign_key,
                    campaign_ref_id=ref_id,
                    flow_id=v["flowid"],
                    from_date=v["fromdate"],
                    to_date=v["todate"],
                    from_time=v["fromtime"],
                    to_time=v["totime"],
                    status="CREATED",
                    request_payload=payload,
                    response_payload=resp_data if isinstance(resp_data, dict) else {"raw": str(resp_data)},
                    created_by=request.user,
                )
            return _relay_response(
                upstream_status,
                resp_data,
                extra={"local_campaign": CpaasCampaignSerializer(campaign).data} if campaign else None,
            )

        return _handle_cpaas_call(run)


class ObdCreateCampaignWithoutFlowView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CreateOBDCampaignWithoutFlowSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required (provide 'dni' or set Default DNI in CPaaS Settings)."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "campaign_Name": v["campaign_Name"],
            "description": v["description"],
            "campaign_Type": str(v["campaign_Type"]),
            "dni": dni,
            "from_Date": v["from_Date"],
            "to_Date": v["to_Date"],
            "from_Time": v["from_Time"],
            "to_Time": v["to_Time"],
            "dial_Timeout": str(v["dial_Timeout"]),
            "retry_Interval_Type": str(v["retry_Interval_Type"]),
            "retry_Interval_Value": v["retry_Interval_Value"],
            "retry_Count": str(v["retry_Count"]),
            "api_Req": v["api_Req"].lower(),
            "ring_Req": (v.get("ring_Req") or "n").lower(),
            "pingback_URL": v.get("pingback_URL", ""),
            "welcome_Prompt": v["welcome_Prompt"].lower(),
            "IsWelcomeWithDynamicVoice": v["IsWelcomeWithDynamicVoice"].lower(),
            "IsCampaignWithDynamicVoice": v["IsCampaignWithDynamicVoice"].lower(),
            "dtmf_Req": v["dtmf_Req"].lower(),
            "dtmf_Length": str(v["dtmf_Length"]),
            "dtmf_Retry": str(v["dtmf_Retry"]),
            "invalid_input_prompt": v["invalid_input_prompt"].lower(),
            "no_input_prompt": v["no_input_prompt"].lower(),
            "retry_Limit_Exceeded_Prompt": v["retry_Limit_Exceeded_Prompt"].lower(),
            "thanks_Prompt": v["thanks_Prompt"].lower(),
            "dtmf_Expect_Type": v["dtmf_Expect_Type"],
            "Dtmf_Values": v["Dtmf_Values"],
            "connection": v.get("connection") or {"proxy": "n", "Auth": "n", "Auth_Type": 1, "header": []},
        }

        def run():
            upstream_status, resp_data = client.request("obd", "/obdcampaignapi/createOBDCampaign", payload=payload)
            campaign_key = ""
            ref_id = ""
            if isinstance(resp_data, dict):
                campaign_key = str(resp_data.get("campaign_ID") or "")
                ref_id = str(resp_data.get("campaign_Ref_ID") or "")
            campaign = None
            if 200 <= upstream_status < 300:
                campaign = CpaasCampaign.objects.create(
                    mode="without_flow",
                    name=v["campaign_Name"],
                    description=v["description"],
                    campaign_key=campaign_key,
                    campaign_ref_id=ref_id,
                    dni=dni,
                    campaign_type=str(v["campaign_Type"]),
                    from_date=v["from_Date"],
                    to_date=v["to_Date"],
                    from_time=v["from_Time"],
                    to_time=v["to_Time"],
                    status="CREATED",
                    request_payload=payload,
                    response_payload=resp_data if isinstance(resp_data, dict) else {"raw": str(resp_data)},
                    created_by=request.user,
                )
            return _relay_response(
                upstream_status,
                resp_data,
                extra={"local_campaign": CpaasCampaignSerializer(campaign).data} if campaign else None,
            )

        return _handle_cpaas_call(run)


class ObdVoiceUploadDynamicView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        voice_file_type = (request.query_params.get("voice_File_Type") or request.data.get("voice_File_Type") or "").strip().upper()
        campaign_id = (request.query_params.get("campaign_ID") or request.data.get("campaign_ID") or "").strip()

        if voice_file_type not in VOICE_FILE_TYPES:
            return Response(
                {"voice_File_Type": [f"Must be one of: {', '.join(sorted(VOICE_FILE_TYPES))}."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not campaign_id:
            return Response({"campaign_ID": ["campaign_ID is required."]}, status=status.HTTP_400_BAD_REQUEST)

        files = {}
        form_data = {}
        has_any_slot = False

        for idx in range(1, 21):
            f_key = f"file_{idx}"
            v_key = f"variable_{idx}"
            t_key = f"text_{idx}"
            l_key = f"lang_{idx}"

            uploaded = request.FILES.get(f_key)
            var_val = (request.data.get(v_key) or "").strip()
            txt_val = (request.data.get(t_key) or "").strip()
            lang_val = (request.data.get(l_key) or "").strip()

            if not uploaded and not var_val and not txt_val:
                continue

            has_any_slot = True
            if uploaded:
                files[f_key] = (uploaded.name, uploaded, uploaded.content_type or "application/octet-stream")
            if var_val:
                form_data[v_key] = var_val
            if txt_val:
                form_data[t_key] = txt_val
            if var_val or txt_val:
                if not lang_val or lang_val not in SUPPORTED_DYNAMIC_VOICE_LANGUAGES:
                    return Response(
                        {
                            l_key: [
                                f"Valid language code required when {v_key} or {t_key} is provided. Supported: {', '.join(sorted(SUPPORTED_DYNAMIC_VOICE_LANGUAGES))}."
                            ]
                        },
                        status=status.HTTP_409_CONFLICT,
                    )
                form_data[l_key] = lang_val

        if not has_any_slot:
            return Response(
                {"detail": "At least one of file_1, variable_1, or text_1 must be provided."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/voiceUploadDynamic",
                params={"voice_File_Type": voice_file_type, "campaign_ID": campaign_id},
                files=files or None,
                form_data=form_data,
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdSampleBaseHeadsView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CampaignIdSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/getsampleBaseHeads",
                payload={"campaign_ID": ser.validated_data["campaign_ID"]},
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdCampaignBaseLoadView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        campaignid = (request.data.get("campaignid") or request.data.get("campaign_ID") or "").strip()
        uploaded = request.FILES.get("file")
        if not campaignid:
            return Response({"campaignid": ["campaignid is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if not uploaded:
            return Response({"file": ["Base file is required."]}, status=status.HTTP_400_BAD_REQUEST)

        def run():
            client = _client(request)
            files = {"file": (uploaded.name, uploaded, uploaded.content_type or "application/octet-stream")}
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/campaignBaseLoad",
                files=files,
                form_data={"campaignid": campaignid},
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdApiCampaignBaseLoadView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        campaign_id = (request.data.get("campaign_ID") or request.data.get("campaignid") or "").strip()
        client = _client(request)
        dni = (request.data.get("dni") or client.config.default_dni or "").strip()
        uploaded = request.FILES.get("file")
        if not campaign_id:
            return Response({"campaign_ID": ["campaign_ID is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if not dni:
            return Response({"dni": ["dni is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if not uploaded:
            return Response({"file": ["Base file is required."]}, status=status.HTTP_400_BAD_REQUEST)

        def run():
            files = {"file": (uploaded.name, uploaded, uploaded.content_type or "application/octet-stream")}
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/APICampaignBaseLoad",
                files=files,
                form_data={"campaign_ID": campaign_id, "dni": dni},
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdActiveDniListView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = ActiveDniListSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/getActiveDNIList",
                payload={"flowId": ser.validated_data["flowId"]},
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdCampaignStatusView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = CampaignIdSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        cid = ser.validated_data["campaign_ID"]

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request(
                "obd",
                "/obdcampaignapi/campaignstatus",
                payload={"campaign_ID": cid},
            )
            if 200 <= upstream_status < 300 and isinstance(resp_data, dict):
                status_text = (resp_data.get("data") or {}).get("currentStatus")
                update_kwargs = {"last_status_payload": resp_data}
                if status_text:
                    update_kwargs["status"] = str(status_text)[:50]
                CpaasCampaign.objects.filter(campaign_key=cid).update(**update_kwargs)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class _BaseObdDataIngestionView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    upstream_endpoint = ""

    def post(self, request):
        ser = CampaignDataIngestionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        payload: Dict[str, Any] = {
            "campaign_ID": v["campaign_ID"],
            "Records": v["Records"],
        }
        dni = v.get("dni") or client.config.default_dni
        if dni:
            payload["dni"] = dni
        if v.get("msisdn"):
            payload["msisdn"] = v["msisdn"]

        def run():
            upstream_status, resp_data = client.request("obd", self.upstream_endpoint, payload=payload)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdStaticDataIngestionView(_BaseObdDataIngestionView):
    upstream_endpoint = "/obdcampaignapi/staticCampaignDataIngestion"


class ObdStaticEncryptedIngestionView(_BaseObdDataIngestionView):
    upstream_endpoint = "/obdcampaignapi/loadStaticOBDCampaignBaseEncrypted"


class ObdDynamicDataIngestionView(_BaseObdDataIngestionView):
    upstream_endpoint = "/obdcampaignapi/dynamicCampaignDataIngestion"


class ObdDynamicEncryptedIngestionView(_BaseObdDataIngestionView):
    upstream_endpoint = "/obdcampaignapi/loadDynamicOBDCampaignBaseEncrypted"


class ObdInstantDataIngestionView(_BaseObdDataIngestionView):
    upstream_endpoint = "/obdcampaignapi/instantobdCampaignDataIngestion"


class ObdModifyCampaignView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = ModifyCampaignSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        payload = {
            "campaign_ID": v["campaign_ID"],
            "from_Date": v["from_Date"],
            "to_Date": v["to_Date"],
            "from_Time": v["from_Time"],
            "to_Time": v["to_Time"],
        }

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request("obd", "/obdcampaignapi/ModifyCampaign", payload=payload)
            if 200 <= upstream_status < 300:
                CpaasCampaign.objects.filter(campaign_key=v["campaign_ID"]).update(
                    from_date=v["from_Date"],
                    to_date=v["to_Date"],
                    from_time=v["from_Time"],
                    to_time=v["to_Time"],
                    status="MODIFIED",
                )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class ObdStartOrStopCampaignView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = StartOrStopCampaignSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        payload = {
            "campaign_ID": v["campaign_ID"],
            "status": v["status"],
        }

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request("obd", "/obdcampaignapi/StartorStop", payload=payload)
            if 200 <= upstream_status < 300:
                CpaasCampaign.objects.filter(campaign_key=v["campaign_ID"]).update(
                    status="STARTED" if v["status"] == "S" else "PAUSED"
                )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# 4. SCHEMA API
# ---------------------------------------------------------------------------

class SchemaDataView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = SchemaDataSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request("schema", "/flowschema/schemadata", payload=ser.validated_data)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class LoadSchemaVariablesView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = LoadSchemaVariablesSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        def run():
            client = _client(request)
            upstream_status, resp_data = client.request(
                "schema",
                "/flowschema/loadschemavariables",
                payload=ser.validated_data,
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# 5. Pull Report API
# ---------------------------------------------------------------------------

class PullReportView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = PullReportSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "dni": dni,
            "fromdate": v.get("fromdate", ""),
            "todate": v.get("todate", ""),
            "calltype": str(v["calltype"]),
            "campaignid": v.get("campaignid", ""),
            "call_id": v.get("call_id", ""),
        }

        def run():
            upstream_status, resp_data = client.request("report", "/pullcalldetails/pullreport", payload=payload, dni=dni)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class PullReportByTimestampView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = PullReportByTimestampSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "dni": dni,
            "fromdatetime": v["fromdatetime"],
            "todatetime": v["todatetime"],
            "calltype": str(v["calltype"]),
            "campaignid": v.get("campaignid", ""),
            "call_id": v.get("call_id", ""),
        }

        def run():
            upstream_status, resp_data = client.request(
                "report",
                "/pullcalldetails/pullreportbytimestamp",
                payload=payload,
                dni=dni,
            )
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# 6. Streaming API
# ---------------------------------------------------------------------------

class StreamingStartView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = StartStreamingSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "call_id": v["call_id"],
            "dni": dni,
            "streaming": v["streaming"],
            "custombody": v.get("custombody", {}),
            "headers": v.get("headers", {}),
        }

        def run():
            upstream_status, resp_data = client.request("streaming", "/streamingapi/Start_Streaming", payload=payload, dni=dni)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class StreamingStopView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = StopStreamingSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "roomid": v["roomid"],
            "dni": dni,
        }

        def run():
            upstream_status, resp_data = client.request("streaming", "/streamingapi/Stop_Streaming", payload=payload, dni=dni)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class C2CStreamingSettingsView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = C2CStreamingSettingsSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "dni": dni,
            "streaming": v.get("streaming", {}),
            "custombody": v.get("custombody", {}),
            "headers": v.get("headers", {}),
        }

        def run():
            upstream_status, resp_data = client.request("streaming", "/streamingapi/c2cStreamingSettings", payload=payload, dni=dni)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


class C2CStreamingControlView(APIView):
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = C2CStreamingControlSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        client = _client(request)
        dni = v.get("dni") or client.config.default_dni
        if not dni:
            return Response({"dni": ["DNI is required."]}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "dni": dni,
            "Action": v["resolved_action"],
        }

        def run():
            upstream_status, resp_data = client.request("streaming", "/streamingapi/c2cStreamingControl", payload=payload, dni=dni)
            return _relay_response(upstream_status, resp_data)

        return _handle_cpaas_call(run)


# ---------------------------------------------------------------------------
# CRM Local Logs, Campaigns, & Webhook Receiver
# ---------------------------------------------------------------------------

class CpaasCallLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CpaasCallLogSerializer
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def get_queryset(self):
        qs = CpaasCallLog.objects.select_related("lead", "lead__customer", "customer", "initiated_by").all()
        lead_id = self.request.query_params.get("lead")
        customer_id = self.request.query_params.get("customer")
        call_status = self.request.query_params.get("status")
        if lead_id:
            qs = qs.filter(lead_id=lead_id)
        if customer_id:
            qs = qs.filter(customer_id=customer_id)
        if call_status:
            qs = qs.filter(status=call_status)
        return qs


class CpaasCampaignViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CpaasCampaignSerializer
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def get_queryset(self):
        qs = CpaasCampaign.objects.select_related("created_by").all()
        mode = self.request.query_params.get("mode")
        if mode:
            qs = qs.filter(mode=mode)
        return qs


class CpaasApiLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CpaasApiLogSerializer
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def get_queryset(self):
        qs = CpaasApiLog.objects.select_related("user").all()
        service = self.request.query_params.get("service")
        if service:
            qs = qs.filter(service=service)
        return qs


class CpaasWebhookEventViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CpaasWebhookEventSerializer
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"
    queryset = CpaasWebhookEvent.objects.all()


class ObdPingbackWebhookView(APIView):
    """Public receiver for Vi CPaaS OBD Pingback callbacks."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        config = CpaasConfig.get_active()
        if config.webhook_secret:
            provided = request.headers.get("X-CPaaS-Secret") or request.query_params.get("secret") or ""
            if provided != config.webhook_secret:
                return Response({"detail": "Invalid webhook secret."}, status=status.HTTP_403_FORBIDDEN)

        safe_headers = {
            k: v
            for k, v in request.headers.items()
            if k.lower() not in ("authorization", "cookie", "x-cpaas-secret")
        }
        payload = request.data if isinstance(request.data, (dict, list)) else {"raw": str(request.data)}
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        ip = forwarded.split(",")[0].strip() if forwarded else request.META.get("REMOTE_ADDR")

        event = CpaasWebhookEvent.objects.create(
            event_type="obd_pingback",
            headers=safe_headers,
            payload=payload if isinstance(payload, dict) else {"items": payload},
            source_ip=ip,
        )
        return Response({"status": "received", "event_id": event.id}, status=status.HTTP_200_OK)
