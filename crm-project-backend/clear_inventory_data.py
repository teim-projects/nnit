import os
import sys

# Ensure django setup
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'krishna_air.settings.dev')

import django
django.setup()

from django.db import transaction
from inventory.models import (
    Category, SubCategory, Brand, UnitOfMeasure, Warehouse,
    InventoryProduct, WarehouseStock, Vendor,
    PurchaseOrder, PurchaseOrderItem,
    GoodsReceiptNote, GoodsReceiptNoteItem,
    MaterialRequisition, MaterialRequisitionItem,
    MaterialTransferNote, MaterialTransferNoteItem,
    DeliveryChallan, DeliveryChallanItem,
    MaterialReturn, MaterialReturnItem,
    StockAdjustment, StockAdjustmentItem,
    BillOfMaterials, BOMComponent
)

def clear_all_inventory():
    print("=== Clearing All Inventory Data ===")
    
    # Dependency order (children / dependent items first)
    deletion_sequence = [
        ("BOMComponent", BOMComponent),
        ("BillOfMaterials", BillOfMaterials),
        ("StockAdjustmentItem", StockAdjustmentItem),
        ("StockAdjustment", StockAdjustment),
        ("MaterialReturnItem", MaterialReturnItem),
        ("MaterialReturn", MaterialReturn),
        ("DeliveryChallanItem", DeliveryChallanItem),
        ("DeliveryChallan", DeliveryChallan),
        ("MaterialTransferNoteItem", MaterialTransferNoteItem),
        ("MaterialTransferNote", MaterialTransferNote),
        ("MaterialRequisitionItem", MaterialRequisitionItem),
        ("MaterialRequisition", MaterialRequisition),
        ("GoodsReceiptNoteItem", GoodsReceiptNoteItem),
        ("GoodsReceiptNote", GoodsReceiptNote),
        ("PurchaseOrderItem", PurchaseOrderItem),
        ("PurchaseOrder", PurchaseOrder),
        ("WarehouseStock", WarehouseStock),
        ("InventoryProduct", InventoryProduct),
        ("Vendor", Vendor),
        ("Warehouse", Warehouse),
        ("SubCategory", SubCategory),
        ("Category", Category),
        ("Brand", Brand),
        ("UnitOfMeasure", UnitOfMeasure),
    ]

    print("\n[BEFORE] Record Counts:")
    for name, model in deletion_sequence:
        print(f"  {name}: {model.objects.count()}")

    with transaction.atomic():
        for name, model in deletion_sequence:
            deleted_count, _ = model.objects.all().delete()
            print(f"Deleted {name}: {deleted_count} records removed")

    print("\n[AFTER] Record Counts (Verification):")
    total_remaining = 0
    for name, model in deletion_sequence:
        c = model.objects.count()
        total_remaining += c
        print(f"  {name}: {c}")

    if total_remaining == 0:
        print("\nSUCCESS: All inventory data has been completely and cleanly removed!")
    else:
        print(f"\nWARNING: {total_remaining} records still remain.")

if __name__ == '__main__':
    clear_all_inventory()
