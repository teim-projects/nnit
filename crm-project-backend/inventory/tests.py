from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient
from .models import Category, SubCategory, Brand, UnitOfMeasure, Warehouse, InventoryProduct, Vendor


class InventoryEndpointsSmokeTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.cat = Category.objects.create(name="Hydraulic", code="HYD")
        self.sub = SubCategory.objects.create(category=self.cat, name="Cylinders", code="CYL")
        self.brand = Brand.objects.create(name="Bosch", code="BSH")
        self.uom = UnitOfMeasure.objects.create(name="Numbers", code="NOS")
        self.wh = Warehouse.objects.create(name="Main", code="WH1", is_primary=True)
        self.prod = InventoryProduct.objects.create(
            sku="SKU-001", name="Hydraulic Cylinder", category=self.cat,
            sub_category=self.sub, brand=self.brand, uom=self.uom
        )
        self.vendor = Vendor.objects.create(name="Apex Steel", code="VND-1")

    def test_all_get_endpoints_return_200(self):
        endpoints = [
            "/api/inventory/categories/",
            "/api/inventory/sub-categories/",
            "/api/inventory/brands/",
            "/api/inventory/uom/",
            "/api/inventory/warehouses/",
            "/api/inventory/products/",
            "/api/inventory/stock/",
            "/api/inventory/vendors/",
            "/api/inventory/purchase-orders/",
            "/api/inventory/grn/",
            "/api/inventory/material-requisitions/",
            "/api/inventory/mtn/",
            "/api/inventory/delivery-challans/",
            "/api/inventory/material-returns/",
            "/api/inventory/stock-adjustments/",
            "/api/inventory/bom/",
            "/api/inventory/price-revisions/",
        ]
        for ep in endpoints:
            res = self.client.get(ep)
            self.assertEqual(res.status_code, 200, f"{ep} returned {res.status_code}: {res.content}")

    def test_create_category(self):
        res = self.client.post(
            "/api/inventory/categories/",
            {"name": "  Electrical  ", "code": "  elc ", "description": "", "is_active": True},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.data["name"], "Electrical")
        self.assertEqual(res.data["code"], "ELC")

    def test_create_category_auto_code_and_duplicate_message(self):
        res = self.client.post(
            "/api/inventory/categories/",
            {"name": "Safety Sensors", "code": ""},
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.data["code"], "SAFETY_SENSORS")

        dup = self.client.post(
            "/api/inventory/categories/",
            {"name": "safety sensors", "code": "OTHER"},
            format="json",
        )
        self.assertEqual(dup.status_code, 400)
        self.assertIn("name", dup.data)


class InventorySchemaGuardTest(TransactionTestCase):
    def test_schema_guard_repairs_missing_column(self):
        from django.db import connection
        from . import schema_guard

        client = APIClient()
        with connection.cursor() as cursor:
            cursor.execute("ALTER TABLE inventory_inventoryproduct DROP COLUMN hsn_code")

        schema_guard._SCHEMA_VERIFIED = False
        res = client.get("/api/inventory/products/")
        self.assertEqual(res.status_code, 200, res.content)

        post_res = client.post(
            "/api/inventory/products/",
            {"sku": "SKU-NEW-01", "name": "Test Boom", "hsn_code": "7315"},
            format="json",
        )
        self.assertEqual(post_res.status_code, 201, post_res.content)
        self.assertEqual(post_res.data["hsn_code"], "7315")
