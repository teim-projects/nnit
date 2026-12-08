from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from api.models import Role
from .models import Customer, lead_management, LeadFollowUp

User = get_user_model()


class DesignRequestsEndpointTest(TestCase):
    def setUp(self):
        self.admin_role, _ = Role.objects.get_or_create(name="admin")
        self.designer_role, _ = Role.objects.get_or_create(name="designer")
        self.sales_role, _ = Role.objects.get_or_create(name="sales")

        self.admin_user = User.objects.create_user(
            email="admin@test.com", password="Password123!", role=self.admin_role
        )
        self.designer_user = User.objects.create_user(
            email="designer@test.com", password="Password123!", role=self.designer_role
        )
        self.sales_a = User.objects.create_user(
            email="salesa@test.com", password="Password123!", role=self.sales_role
        )
        self.sales_b = User.objects.create_user(
            email="salesb@test.com", password="Password123!", role=self.sales_role
        )

        self.customer = Customer.objects.create(
            name="Shree Associates", contact_number="9890907870"
        )

        # 1. Pending sent lead assigned to sales_a
        self.pending_lead = lead_management.objects.create(
            customer=self.customer,
            lead_source="reference",
            project_name="Avdhut Residency",
            company_name="Shree Associates",
            site_requirement="2DP101 Stack",
            assign_to=self.sales_a,
            creatd_by=self.sales_a,
            is_sent=True,
            is_received=False,
        )
        LeadFollowUp.objects.create(
            lead=self.pending_lead,
            followup_date="2026-12-08",
            remarks="Need layout",
            created_by=self.sales_a,
        )

        # 2. Old completed lead (is_received=True, cad_file_name set, even if is_sent=False)
        self.old_completed = lead_management.objects.create(
            customer=self.customer,
            lead_source="reference",
            project_name="Veera Skies",
            company_name="CTM Developer",
            assign_to=self.sales_b,
            creatd_by=self.sales_b,
            is_sent=False,
            is_received=True,
            cad_file_name="veera_skies_v1.dwg",
        )

        # 3. Unsent lead (should NOT appear)
        self.unsent_lead = lead_management.objects.create(
            customer=self.customer,
            lead_source="other",
            project_name="Draft Lead",
            assign_to=self.sales_a,
            is_sent=False,
            is_received=False,
        )

        self.client = APIClient()

    def test_admin_sees_all_pending_and_old_completed(self):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get("/lead/lead/design-requests/")
        self.assertEqual(res.status_code, 200)
        ids = {row["id"] for row in res.data}
        self.assertEqual(ids, {self.pending_lead.id, self.old_completed.id})
        self.assertNotIn(self.unsent_lead.id, ids)

    def test_designer_sees_all_pending_and_old_completed(self):
        self.client.force_authenticate(user=self.designer_user)
        res = self.client.get("/lead/lead/design-requests/")
        self.assertEqual(res.status_code, 200)
        ids = {row["id"] for row in res.data}
        self.assertEqual(ids, {self.pending_lead.id, self.old_completed.id})

    def test_sales_sees_only_own_design_requests(self):
        self.client.force_authenticate(user=self.sales_a)
        res = self.client.get("/lead/lead/design-requests/")
        self.assertEqual(res.status_code, 200)
        ids = {row["id"] for row in res.data}
        self.assertEqual(ids, {self.pending_lead.id})

    def test_lead_list_design_only_filter(self):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get("/lead/lead/?design_only=true&page_size=500")
        self.assertEqual(res.status_code, 200)
        results = res.data["results"] if isinstance(res.data, dict) else res.data
        ids = {row["id"] for row in results}
        self.assertEqual(ids, {self.pending_lead.id, self.old_completed.id})

    def test_upload_cad_marks_received_and_remains_in_design_requests(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        self.client.force_authenticate(user=self.designer_user)
        cad = SimpleUploadedFile("layout_v1.dwg", b"dummy-dwg-content", content_type="application/acad")
        res = self.client.patch(
            f"/lead/lead/{self.unsent_lead.id}/upload-cad/",
            {"cad_file": cad},
            format="multipart",
        )
        self.assertEqual(res.status_code, 200)
        self.unsent_lead.refresh_from_db()
        self.assertTrue(self.unsent_lead.is_received)
        self.assertEqual(self.unsent_lead.cad_file_name, "layout_v1.dwg")

        list_res = self.client.get("/lead/lead/design-requests/")
        self.assertEqual(list_res.status_code, 200)
        ids = {row["id"] for row in list_res.data}
        self.assertIn(self.unsent_lead.id, ids)
