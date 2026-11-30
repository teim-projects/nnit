import os
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'krishna_air.settings.dev')

import django
django.setup()

from django.db import transaction
from django.apps import apps

def clear_test_data():
    print("=== Clearing All Test / Sample Data (Keeping Users & Logins) ===")

    QuotationVersion = apps.get_model('quotation', 'QuotationVersion')
    Quotation = apps.get_model('quotation', 'Quotation')
    AMCContract = apps.get_model('amc', 'AMCContract')
    LeadFollowUp = apps.get_model('lead_management', 'LeadFollowUp')
    lead_mgmt = apps.get_model('lead_management', 'lead_management')
    Customer = apps.get_model('lead_management', 'Customer')
    ParkingProduct = apps.get_model('parking_products', 'ParkingProduct')
    ProductCategory = apps.get_model('parking_products', 'ProductCategory')

    deletion_sequence = [
        ("QuotationVersion", QuotationVersion),
        ("Quotation", Quotation),
        ("AMCContract", AMCContract),
        ("LeadFollowUp", LeadFollowUp),
        ("lead_management", lead_mgmt),
        ("Customer", Customer),
        ("ParkingProduct", ParkingProduct),
        ("ProductCategory", ProductCategory),
    ]

    print("\n[BEFORE] Record Counts:")
    for name, model in deletion_sequence:
        print(f"  {name}: {model.objects.count()}")

    with transaction.atomic():
        for name, model in deletion_sequence:
            deleted_count, _ = model.objects.all().delete()
            print(f"Deleted {name}: {deleted_count} removed")

    print("\n[AFTER] Record Counts (Verification):")
    total_remaining = 0
    for name, model in deletion_sequence:
        c = model.objects.count()
        total_remaining += c
        print(f"  {name}: {c}")

    # Check that users are preserved
    User = apps.get_model('api', 'CustomUser')
    Role = apps.get_model('api', 'Role')
    print(f"\n[VERIFIED] Users preserved: {User.objects.count()}")
    print(f"[VERIFIED] Roles preserved: {Role.objects.count()}")

    if total_remaining == 0:
        print("\nSUCCESS: All test data successfully removed while keeping user accounts!")
    else:
        print(f"\nWARNING: {total_remaining} records still remain.")

if __name__ == '__main__':
    clear_test_data()
