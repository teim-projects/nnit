import uuid
from datetime import timedelta
from typing import Any, Dict

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.permissions import HasModulePermission, IsAdminOrSubAdmin
from lead_management.models import Customer, lead_management

from .client import CpaasClient, CpaasClientError
from .models import CpaasCallLog, CpaasConfig, PendingCallRoute
from .serializers import (
    CallConferenceSerializer,
    CallDisconnectionSerializer,
    CpaasCallLogSerializer,
    CpaasConfigSerializer,
    HoldOrResumeSerializer,
    InitiateCallSerializer,
    PendingCallRouteSerializer,
    RouteLookupSerializer,
    RoutePrepareSerializer,
)


def _norm_10(phone: str) -> str:
    """Normalize '+91 98201-12233' / '09820112233' -> '9820112233'."""
    digits = "".join(ch for ch in str(phone or "") if ch.isdigit())
    return digits[-10:] if len(digits) > 10 else digits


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


# ---------------------------------------------------------------------------
# VMN Outbound Patching & Customer Route Lookup API
# ---------------------------------------------------------------------------

class RoutePrepareView(APIView):
    """
    Called by CRM frontend when an agent clicks the Dialer button on a Lead/Customer.
    Stores a short-lived PendingCallRoute (agent_number + VMN -> customer_number)
    and returns the VMN + tel: URI so the agent's dialer opens with the VMN ready.
    """

    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def post(self, request):
        ser = RoutePrepareSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        v = ser.validated_data
        config = CpaasConfig.get_active()

        # Resolve VMN: explicit override -> default_dni -> default_cli
        raw_vmn = (v.get("vmn") or config.default_dni or config.default_cli or "").strip()
        if not raw_vmn:
            return Response(
                {"detail": "VMN is not configured. Set Default VMN (DNI) or Default CLI in CPaaS Settings."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Resolve Agent mobile: explicit -> user.mobile_no -> first configured agent number
        raw_agent = (v.get("agent_number") or getattr(request.user, "mobile_no", "") or "").strip()
        allowed_agents = config.get_agent_numbers()
        if not raw_agent and allowed_agents:
            raw_agent = allowed_agents[0]
        if not raw_agent:
            return Response(
                {"detail": "Agent mobile number (caller_number) is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        agent_10 = _norm_10(raw_agent)
        vmn_10 = _norm_10(raw_vmn)
        cust_10 = _norm_10(v["customer_number"])

        if len(agent_10) != 10:
            return Response({"agent_number": ["Please provide a valid 10-digit agent mobile number."]}, status=status.HTTP_400_BAD_REQUEST)
        if len(vmn_10) != 10:
            return Response({"vmn": ["Please provide a valid 10-digit VMN number."]}, status=status.HTTP_400_BAD_REQUEST)
        if len(cust_10) != 10:
            return Response({"customer_number": ["Please provide a valid 10-digit customer mobile number."]}, status=status.HTTP_400_BAD_REQUEST)

        lead_obj = None
        customer_obj = None
        if v.get("lead_id"):
            lead_obj = get_object_or_404(lead_management, pk=v["lead_id"])
            customer_obj = lead_obj.customer
        elif v.get("customer_id"):
            customer_obj = get_object_or_404(Customer, pk=v["customer_id"])

        ttl = int(v["ttl_seconds"])
        expires_at = timezone.now() + timedelta(seconds=ttl)

        with transaction.atomic():
            # Supersede any older PENDING mapping for the same agent + VMN
            PendingCallRoute.objects.filter(
                caller_number=agent_10,
                vmn=vmn_10,
                status="PENDING",
            ).update(status="EXPIRED")

            route = PendingCallRoute.objects.create(
                caller_number=agent_10,
                vmn=vmn_10,
                display_vmn=raw_vmn,
                b_party=cust_10,
                lead=lead_obj,
                customer=customer_obj,
                created_by=request.user,
                status="PENDING",
                notes=v.get("notes", ""),
                expires_at=expires_at,
            )

        return Response(
            {
                "status": "success",
                "route_id": route.id,
                "caller_number": agent_10,
                "vmn": raw_vmn,
                "b_party": cust_10,
                "dial_uri": f"tel:{raw_vmn}",
                "expires_in_seconds": ttl,
                "expires_at": route.expires_at,
                "route": PendingCallRouteSerializer(route).data,
            },
            status=status.HTTP_200_OK,
        )


class RoutePrepareStatusView(APIView):
    """Allows the frontend dialer modal to poll whether a prepared route has been matched."""

    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def get(self, request, pk):
        route = get_object_or_404(
            PendingCallRoute.objects.select_related("lead", "lead__customer", "customer", "created_by"),
            pk=pk,
        )
        if route.status == "PENDING" and route.expires_at <= timezone.now():
            route.status = "EXPIRED"
            route.save(update_fields=["status", "updated_at"])
        return Response(PendingCallRouteSerializer(route).data, status=status.HTTP_200_OK)


class PendingCallRouteViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only list of prepared VMN routes for CPaaS Console monitoring."""

    serializer_class = PendingCallRouteSerializer
    permission_classes = [IsAuthenticated, HasModulePermission]
    module_key = "cpaas"

    def get_queryset(self):
        # Opportunistically expire stale PENDING routes
        PendingCallRoute.objects.filter(status="PENDING", expires_at__lte=timezone.now()).update(status="EXPIRED")
        qs = PendingCallRoute.objects.select_related("lead", "lead__customer", "customer", "created_by").all()
        status_param = self.request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param.upper())
        lead_id = self.request.query_params.get("lead")
        if lead_id:
            qs = qs.filter(lead_id=lead_id)
        return qs


class RouteLookupView(APIView):
    """
    External Customer Routing API – Route Lookup (POST /route/lookup).
    Called over HTTPS by the telecom platform (Vi / MyVi) whenever a call lands on a VMN.

    Request JSON:
        { "caller_number": "9XXXXXXXXX", "vmn": "9XXXXXXXXX", "call_id": "a1b2c3d4-0001" }

    Success Response (HTTP 200):
        { "status": "success", "b_party": "8XXXXXXXXX" }
    """

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        ser = RouteLookupSerializer(data=request.data)
        if not ser.is_valid():
            return Response(
                {"status": "error", "errors": ser.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        config = CpaasConfig.get_active()
        if config.webhook_secret:
            req_secret = (
                request.headers.get("X-Webhook-Secret")
                or request.headers.get("X-API-Key")
                or ""
            )
            if req_secret != config.webhook_secret:
                return Response(
                    {"status": "error", "message": "Invalid webhook secret"},
                    status=status.HTTP_403_FORBIDDEN,
                )

        raw_caller = ser.validated_data["caller_number"].strip()
        raw_vmn = ser.validated_data["vmn"].strip()
        call_id = (ser.validated_data.get("call_id") or "").strip()

        caller_10 = _norm_10(raw_caller)
        vmn_10 = _norm_10(raw_vmn)
        if len(caller_10) < 7 or len(vmn_10) < 7:
            return Response(
                {"status": "error", "message": "Invalid caller_number or vmn"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        b_party = None
        matched_lead = None
        matched_customer = None
        matched_user = None
        route_mode = "inbound_fallback"
        now = timezone.now()

        # 1) OUTBOUND PATCH: Check latest active PendingCallRoute for (agent caller_number, vmn)
        with transaction.atomic():
            pending = (
                PendingCallRoute.objects.select_for_update()
                .filter(
                    caller_number=caller_10,
                    vmn=vmn_10,
                    status="PENDING",
                    expires_at__gt=now,
                )
                .select_related("lead", "customer", "created_by")
                .order_by("-created_at")
                .first()
            )
            if pending:
                b_party = pending.b_party
                matched_lead = pending.lead
                matched_customer = pending.customer
                matched_user = pending.created_by
                route_mode = "outbound_patch"
                pending.status = "MATCHED"
                pending.call_id = call_id
                pending.matched_at = now
                pending.save(update_fields=["status", "call_id", "matched_at", "updated_at"])

        # 2) INBOUND CALLBACK FALLBACK: Existing customer dialing VMN directly
        if not b_party and len(caller_10) == 10:
            matched_customer = Customer.objects.filter(contact_number__endswith=caller_10).first()
            if matched_customer:
                matched_lead = (
                    lead_management.objects.filter(customer=matched_customer)
                    .select_related("assign_to")
                    .order_by("-created_at")
                    .first()
                )
                if matched_lead and matched_lead.assign_to and matched_lead.assign_to.mobile_no:
                    b_party = _norm_10(matched_lead.assign_to.mobile_no)
                    route_mode = "inbound_assigned_agent"

        # 3) DEFAULT AGENT FALLBACK: First configured agent number in CpaasConfig
        if not b_party:
            agents = config.get_agent_numbers()
            if agents:
                b_party = _norm_10(agents[0])
                route_mode = "default_agent_fallback"

        if not b_party:
            return Response(
                {"status": "error", "message": "No destination b_party configured"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # 4) Record call log for CRM visibility & tracing
        CpaasCallLog.objects.create(
            call_id=call_id,
            cli=raw_vmn,
            apartyno=raw_caller,
            bpartyno=b_party,
            status="INITIATED",
            lead=matched_lead,
            customer=matched_customer,
            initiated_by=matched_user,
            raw_response={
                "mode": route_mode,
                "caller_number": raw_caller,
                "vmn": raw_vmn,
                "call_id": call_id,
                "b_party": b_party,
            },
            notes=f"Route Lookup ({route_mode})",
        )

        return Response(
            {"status": "success", "b_party": b_party},
            status=status.HTTP_200_OK,
        )
