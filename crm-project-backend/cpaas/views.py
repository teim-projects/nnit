import uuid
from typing import Any, Dict

from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.permissions import HasModulePermission, IsAdminOrSubAdmin
from lead_management.models import Customer, lead_management

from .client import CpaasClient, CpaasClientError
from .models import CpaasCallLog, CpaasConfig
from .serializers import (
    CallConferenceSerializer,
    CallDisconnectionSerializer,
    CpaasCallLogSerializer,
    CpaasConfigSerializer,
    HoldOrResumeSerializer,
    InitiateCallSerializer,
)


def _client(request) -> CpaasClient:
    return CpaasClient(user=request.user)


def _handle_cpaas_call(fn):
    try:
        return fn()
    except CpaasClientError as exc:
        # Never forward an upstream provider 401 to the browser — axios treats 401 as CRM JWT expiry and logs the user out.
        http_status = (
            status.HTTP_502_BAD_GATEWAY
            if exc.status_code == status.HTTP_401_UNAUTHORIZED
            else (exc.status_code if 400 <= exc.status_code <= 599 else status.HTTP_502_BAD_GATEWAY)
        )
        return Response(
            {
                "detail": exc.message,
                "upstream_status": exc.status_code,
                "upstream_response": exc.response_data,
            },
            status=http_status,
        )


def _relay_response(upstream_status: int, data: Any, extra: Dict[str, Any] = None) -> Response:
    # Never forward an upstream provider 401 to the browser — axios treats 401 as CRM JWT expiry and logs the user out.
    if upstream_status == status.HTTP_401_UNAUTHORIZED:
        http_status = status.HTTP_502_BAD_GATEWAY
    else:
        http_status = upstream_status if 200 <= upstream_status < 600 else 200
    if isinstance(data, dict):
        body = dict(data)
        if upstream_status == status.HTTP_401_UNAUTHORIZED:
            body.setdefault("upstream_status", upstream_status)
        if extra:
            body.update(extra)
        return Response(body, status=http_status)
    body = {"result": data}
    if upstream_status == status.HTTP_401_UNAUTHORIZED:
        body["upstream_status"] = upstream_status
    if extra:
        body.update(extra)
    return Response(body, status=http_status)


# ---------------------------------------------------------------------------
# Click-to-Call Config (needed for default CLI, saved Agent Numbers & Auth)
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


# ---------------------------------------------------------------------------
# CTC API (Click-to-Call)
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

        allowed_agents = client.config.get_agent_numbers()
        apartyno = (v.get("apartyno") or "").strip().replace(" ", "")
        if allowed_agents:
            if not apartyno:
                apartyno = allowed_agents[0]
            else:
                def _norm_digits(num):
                    digits = "".join(ch for ch in str(num) if ch.isdigit())
                    return digits[-10:] if len(digits) > 10 else digits

                matched_agent = next(
                    (
                        a for a in allowed_agents
                        if a == apartyno or _norm_digits(a) == _norm_digits(apartyno)
                    ),
                    None,
                )
                if not matched_agent:
                    return Response(
                        {
                            "apartyno": [
                                f"Invalid agent number. Allowed agent numbers: {', '.join(allowed_agents)}"
                            ]
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                apartyno = matched_agent
        elif not apartyno:
            return Response(
                {"apartyno": ["Agent number (apartyno) is required."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reference_id = v.get("reference_id") or f"CRM-{uuid.uuid4().hex[:10]}"
        payload = {
            "cli": cli,
            "apartyno": apartyno,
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
                apartyno=apartyno,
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
# Click-to-Call Local Logs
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
