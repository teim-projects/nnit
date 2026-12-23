from io import BytesIO
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from api.models import Role
from lead_management.models import Customer, lead_management

from .crypto import decrypt_secret, encrypt_secret
from .models import CpaasApiLog, CpaasCallLog, CpaasCampaign, CpaasConfig, CpaasTokenCache, CpaasWebhookEvent

User = get_user_model()


def _mock_http_response(status_code=200, json_data=None, text_data=""):
    resp = MagicMock()
    resp.status_code = status_code
    if json_data is not None:
        resp.json.return_value = json_data
    else:
        resp.json.side_effect = ValueError("No JSON")
    resp.text = text_data
    return resp


class CpaasAllEndpointsTestCase(TestCase):
    def setUp(self):
        self.admin_role, _ = Role.objects.get_or_create(name="admin")
        self.user = User.objects.create_user(
            email="cpaas_admin@example.com",
            mobile_no="9999900001",
            password="Password123!",
            role=self.admin_role,
            is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

        self.customer = Customer.objects.create(
            name="Test Parking Client",
            contact_number="9876543210",
            email="client@example.com",
        )
        self.lead = lead_management.objects.create(
            customer=self.customer,
            lead_source="google_ads",
            status="open",
        )

        self.config = CpaasConfig.get_active()
        self.config.default_cli = "1011111189"
        self.config.default_dni = "9711111142"
        self.config.ctc_username = "ctc_user"
        self.config.ctc_password = "ctc_secret_password"
        self.config.obd_username = "obd_user"
        self.config.obd_password = "obd_secret_password"
        self.config.schema_username = "schema_user"
        self.config.schema_password = "schema_secret_password"
        self.config.report_username = "report_user"
        self.config.report_password = "report_secret_password"
        self.config.streaming_username = "stream_user"
        self.config.streaming_password = "stream_secret_password"
        self.config.mock_mode = False
        self.config.save()

    def test_password_encryption_and_config_masking(self):
        self.config.refresh_from_db()
        self.assertTrue(self.config.ctc_password.startswith("enc::"))
        self.assertEqual(decrypt_secret(self.config.ctc_password), "ctc_secret_password")
        self.assertEqual(decrypt_secret(encrypt_secret("abc")), "abc")

        res = self.client.get("/api/cpaas/config/")
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("ctc_password", res.data)
        self.assertTrue(res.data["has_ctc_password"])

        # Blank password in PATCH preserves existing encrypted secret
        res2 = self.client.patch("/api/cpaas/config/", {"default_cli": "1022222289", "ctc_password": ""}, format="json")
        self.assertEqual(res2.status_code, 200)
        self.config.refresh_from_db()
        self.assertEqual(decrypt_secret(self.config.ctc_password), "ctc_secret_password")
        self.assertEqual(self.config.default_cli, "1022222289")

    @patch("cpaas.client.requests.post")
    def test_ctc_full_lifecycle_and_validation(self, mock_post):
        # Invalid rule: channelflag=1 with recordingflag=2
        bad = self.client.post(
            "/api/cpaas/ctc/initiate-call/",
            {
                "apartyno": "9800000001",
                "bpartyno": "9876543210",
                "channelflag": 1,
                "recordingflag": 2,
            },
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        self.assertFalse(mock_post.called)

        # Auth + Initiate Call
        mock_post.side_effect = [
            _mock_http_response(200, {"idToken": "jwt-ctc-token-1234567890", "expiresIn": 86400}),
            _mock_http_response(
                200,
                {
                    "status": 1,
                    "message": {"RespId": 200, "Response": "success", "ReqId": 101, "callid": 26988056},
                    "requestid": "101",
                },
            ),
            # Hold
            _mock_http_response(200, {"status": 1, "message": "success"}),
            # Conference
            _mock_http_response(200, {"status": 1, "message": "Conference added"}),
            # Disconnection
            _mock_http_response(200, {"status": 1, "message": "Call Disconnected"}),
            # Holdmusic upload
            _mock_http_response(200, text_data='"File saved!"'),
        ]

        init_res = self.client.post(
            "/api/cpaas/ctc/initiate-call/",
            {
                "apartyno": "9800000001",
                "bpartyno": "9876543210",
                "lead_id": self.lead.id,
                "channelflag": 0,
                "dtmfflag": 0,
                "recordingflag": 2,
            },
            format="json",
        )
        self.assertEqual(init_res.status_code, 200)
        self.assertEqual(init_res.data["message"]["callid"], 26988056)
        call_log = CpaasCallLog.objects.get(call_id="26988056")
        self.assertEqual(call_log.lead_id, self.lead.id)
        self.assertEqual(call_log.customer_id, self.customer.id)

        # Hold
        hold_res = self.client.post(
            "/api/cpaas/ctc/hold-or-resume/",
            {"call_id": "26988056", "HoldorResume": "1"},
            format="json",
        )
        self.assertEqual(hold_res.status_code, 200)
        call_log.refresh_from_db()
        self.assertTrue(call_log.is_on_hold)
        self.assertEqual(call_log.status, "ON_HOLD")

        # Conference
        conf_res = self.client.post(
            "/api/cpaas/ctc/call-conference/",
            {"call_id": "26988056", "cparty_number": "8100000041"},
            format="json",
        )
        self.assertEqual(conf_res.status_code, 200)
        call_log.refresh_from_db()
        self.assertTrue(call_log.is_conference)
        self.assertEqual(call_log.status, "CONFERENCE")

        # Disconnection
        disc_res = self.client.post(
            "/api/cpaas/ctc/call-disconnection/",
            {"call_id": "26988056"},
            format="json",
        )
        self.assertEqual(disc_res.status_code, 200)
        call_log.refresh_from_db()
        self.assertEqual(call_log.status, "DISCONNECTED")

        # Hold music upload
        audio = SimpleUploadedFile("hold.wav", b"RIFFDATA", content_type="audio/wav")
        upload_res = self.client.post("/api/cpaas/ctc/hold-music-upload/", {"file": audio}, format="multipart")
        self.assertEqual(upload_res.status_code, 200)

        # Verify sensitive creds redacted in API logs
        auth_log = CpaasApiLog.objects.filter(endpoint="/clicktocall/AuthToken").first()
        self.assertEqual(auth_log.request_payload["password"], "***REDACTED***")

    @patch("cpaas.client.requests.post")
    def test_token_auto_refresh_on_406(self, mock_post):
        # Pre-seed stale token
        from django.utils import timezone
        CpaasTokenCache.objects.create(
            service="ctc",
            dni="",
            token="stale-token",
            expires_at=timezone.now() + timezone.timedelta(hours=1),
        )
        mock_post.side_effect = [
            _mock_http_response(406, {"error": "token expired"}),
            _mock_http_response(200, {"idToken": "fresh-jwt-token-999999999", "expiresIn": 86400}),
            _mock_http_response(200, {"status": 1, "message": "Call Disconnected"}),
        ]
        res = self.client.post(
            "/api/cpaas/ctc/call-disconnection/",
            {"call_id": "26988056"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(mock_post.call_count, 3)

    @patch("cpaas.client.requests.post")
    def test_obd_with_and_without_flow_endpoints(self, mock_post):
        mock_post.side_effect = [
            _mock_http_response(200, {"idToken": "jwt-obd-token-1234567890", "expiresIn": 86400}),
            _mock_http_response(200, {"status": 1, "campainKey": "KEY123==", "campaign_Ref_ID": 119223}),
            _mock_http_response(200, {"status": "success", "campaign_ID": "NOFLOW123==", "campaign_Ref_ID": 7269}),
            _mock_http_response(200, {"status": "success", "variables": ["msisdn", "name"]}),
            _mock_http_response(200, {"data": {"rowsAffected": "1"}}),
            _mock_http_response(200, {"dniList": ["9800000010"]}),
            _mock_http_response(200, {"data": {"campaignName": "Camp1", "currentStatus": "Active"}}),
            _mock_http_response(200, {"data": {"status": "success"}}),
            _mock_http_response(200, {"data": {"status": "success"}}),
            _mock_http_response(200, {"data": {"rowsAffected": 1}}),
            _mock_http_response(200, {"data": {"rowsAffected": 1}}),
            _mock_http_response(200, {"success": True, "statusCode": 200, "data": {"rowsAffected": 1}}),
            _mock_http_response(200, {"data": {"status": "success"}}),
            _mock_http_response(200, {"data": {"status": "success"}}),
            _mock_http_response(200, {"status": 1, "message": "success"}),
            _mock_http_response(200, {"data": {"status": "success"}}),
        ]

        # 1. Create with flow
        r1 = self.client.post(
            "/api/cpaas/obd/create-campaign/",
            {
                "flowid": "9932MkNO==",
                "fromdate": "2026-12-15",
                "todate": "2026-12-20",
                "fromtime": "09:00:00",
                "totime": "20:00:00",
                "dialtimeout": 20,
                "name": "WinterPromo",
                "description": "Promo",
                "retryintervaltype": "0",
                "retryintervalvalue": 5,
                "retrycount": 1,
            },
            format="json",
        )
        self.assertEqual(r1.status_code, 200)
        self.assertTrue(CpaasCampaign.objects.filter(campaign_key="KEY123==").exists())

        # 2. Create without flow (Instant OBD type 5 forces retry_Count=0)
        r2 = self.client.post(
            "/api/cpaas/obd/create-obd-campaign/",
            {
                "campaign_Name": "InstantTest",
                "description": "Instant",
                "campaign_Type": "5",
                "from_Date": "2026-12-15",
                "to_Date": "2026-12-15",
                "from_Time": "09:00:00",
                "to_Time": "20:00:00",
                "dial_Timeout": "20",
                "retry_Interval_Type": "0",
                "retry_Interval_Value": 5,
                "retry_Count": 3,
                "api_Req": "n",
                "welcome_Prompt": "n",
                "IsWelcomeWithDynamicVoice": "n",
                "IsCampaignWithDynamicVoice": "n",
                "dtmf_Req": "n",
                "dtmf_Length": "1",
                "dtmf_Retry": 1,
                "invalid_input_prompt": "n",
                "no_input_prompt": "n",
                "retry_Limit_Exceeded_Prompt": "n",
                "thanks_Prompt": "n",
                "dtmf_Expect_Type": "v",
                "Dtmf_Values": [1, 2],
            },
            format="json",
        )
        self.assertEqual(r2.status_code, 200)
        inst_camp = CpaasCampaign.objects.get(campaign_key="NOFLOW123==")
        self.assertEqual(inst_camp.request_payload["retry_Count"], "0")

        # 3. Sample heads, base load, active dni, status, ingestion, modify, start/stop, voice upload
        self.assertEqual(self.client.post("/api/cpaas/obd/sample-base-heads/", {"campaign_ID": "KEY123=="}, format="json").status_code, 200)

        csv_file = SimpleUploadedFile("base.csv", b"msisdn,name\n9800000010,Test\n", content_type="text/csv")
        self.assertEqual(self.client.post("/api/cpaas/obd/campaign-base-load/", {"campaignid": "KEY123==", "file": csv_file}, format="multipart").status_code, 200)

        self.assertEqual(self.client.post("/api/cpaas/obd/active-dni-list/", {"flowId": "9932MkNO=="}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/campaign-status/", {"campaign_ID": "KEY123=="}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/static-data-ingestion/", {"campaign_ID": "KEY123==", "Records": [{"msisdn": "9800000010"}]}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/static-base-encrypted/", {"campaign_ID": "KEY123==", "Records": [{"msisdn": "ENC"}]}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/dynamic-data-ingestion/", {"campaign_ID": "NOFLOW123==", "Records": [{"msisdn": "9800000010"}]}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/dynamic-base-encrypted/", {"campaign_ID": "NOFLOW123==", "Records": [{"msisdn": "ENC"}]}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/instant-data-ingestion/", {"campaign_ID": "NOFLOW123==", "Records": [{"msisdn": "9800000010"}]}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/modify-campaign/", {"campaign_ID": "KEY123==", "from_Date": "2026-12-16", "to_Date": "2026-12-21", "from_Time": "09:00:00", "to_Time": "21:00:00"}, format="json").status_code, 200)

        csv_file2 = SimpleUploadedFile("apibase.csv", b"msisdn,name\n9800000010,Test\n", content_type="text/csv")
        self.assertEqual(self.client.post("/api/cpaas/obd/api-campaign-base-load/", {"campaign_ID": "NOFLOW123==", "file": csv_file2}, format="multipart").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/obd/start-or-stop/", {"campaign_ID": "NOFLOW123==", "status": "S"}, format="json").status_code, 200)

        # Voice upload validation: invalid language returns 409
        bad_voice = self.client.post(
            "/api/cpaas/obd/voice-upload-dynamic/",
            {"campaign_ID": "NOFLOW123==", "voice_File_Type": "C", "text_1": "Namaste", "lang_1": "xx-YY"},
            format="multipart",
        )
        self.assertEqual(bad_voice.status_code, 409)

        good_voice = self.client.post(
            "/api/cpaas/obd/voice-upload-dynamic/",
            {"campaign_ID": "NOFLOW123==", "voice_File_Type": "C", "text_1": "Namaste", "lang_1": "hi-IN"},
            format="multipart",
        )
        self.assertEqual(good_voice.status_code, 200)

    @patch("cpaas.client.requests.post")
    def test_schema_reports_and_streaming_endpoints(self, mock_post):
        mock_post.side_effect = [
            # Schema Auth (note capital Idtoken + string expiresIn)
            _mock_http_response(200, {"Idtoken": "jwt-schema-token-12345", "expiresIn": "86400"}),
            _mock_http_response(200, {"schemadata": {"status": 1, "data": [{"msisdn": "9800000010"}]}}),
            _mock_http_response(200, {"data": {"rowsAffected": 1}}),
            # Report Auth
            _mock_http_response(200, {"idToken": "jwt-report-token-12345", "expiresIn": 86400, "circle": "AP"}),
            _mock_http_response(200, {"report": [{"call_id": "26988056"}]}),
            _mock_http_response(200, {"report": [{"call_id": "26988057"}]}),
            # Streaming Auth (nested data.token)
            _mock_http_response(200, {"status": "success", "code": 200, "data": {"token": "jwt-stream-token-12345"}}),
            _mock_http_response(200, {"success": "true", "statusCode": 201, "data": {"configurationDetails": {}}}),
            _mock_http_response(200, {"statusCode": 200, "status": 1, "message": "stopped"}),
            _mock_http_response(200, {"status": 200, "message": "set"}),
            _mock_http_response(200, {"status": 200, "message": "started"}),
        ]

        # Schema
        self.assertEqual(self.client.post("/api/cpaas/schema/data/", {"flowid": "FL1", "schemauid": "schema_45"}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/schema/load-variables/", {"flowid": "FL1", "schemauid": "schema_45", "append": False, "data": [{"msisdn": "9800000010"}]}, format="json").status_code, 200)

        # Pull Report validation: calltype 4 requires campaignid, doesn't require fromdate/todate
        self.assertEqual(self.client.post("/api/cpaas/reports/pull/", {"calltype": "4"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/cpaas/reports/pull/", {"calltype": "4", "campaignid": "119223"}, format="json").status_code, 200)
        self.assertEqual(
            self.client.post(
                "/api/cpaas/reports/pull-by-timestamp/",
                {"fromdatetime": "15/12/2026 09:00:00", "todatetime": "15/12/2026 10:00:00", "calltype": "1"},
                format="json",
            ).status_code,
            200,
        )

        # Streaming
        self.assertEqual(
            self.client.post(
                "/api/cpaas/streaming/start/",
                {"call_id": "30401510", "streaming": {"configuration": {}, "connection": {}}},
                format="json",
            ).status_code,
            200,
        )
        self.assertEqual(self.client.post("/api/cpaas/streaming/stop/", {"roomid": "AP_3192_0"}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/streaming/c2c-settings/", {"streaming": {"configuration": {}}}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/api/cpaas/streaming/c2c-control/", {"Action": 1}, format="json").status_code, 200)

    def test_mock_mode_and_pingback_webhook(self):
        self.config.mock_mode = True
        self.config.webhook_secret = "my-secret"
        self.config.save()

        res = self.client.post(
            "/api/cpaas/ctc/initiate-call/",
            {"apartyno": "9800000001", "bpartyno": "9800000002"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data.get("mock"))

        # Webhook receiver without auth header
        anon = APIClient()
        bad_wh = anon.post("/api/cpaas/webhooks/obd-pingback/", {"callid": "123"}, format="json")
        self.assertEqual(bad_wh.status_code, 403)

        good_wh = anon.post(
            "/api/cpaas/webhooks/obd-pingback/?secret=my-secret",
            {"callid": "123", "status": "ANSWERED"},
            format="json",
        )
        self.assertEqual(good_wh.status_code, 200)
        self.assertEqual(CpaasWebhookEvent.objects.count(), 1)
