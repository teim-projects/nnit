from django.core.management.base import BaseCommand
from amc.terms_models import AMCTermsMaster, DEFAULT_AMC_TERMS


class Command(BaseCommand):
    help = "Populate default AMC Terms & Conditions from NNIT AMC Agreement template"

    def handle(self, *args, **kwargs):
        created_count = 0
        updated_count = 0

        for term_data in DEFAULT_AMC_TERMS:
            _, created = AMCTermsMaster.objects.update_or_create(
                sequence=term_data["sequence"],
                title=term_data["title"],
                defaults={
                    "content": term_data["content"],
                    "amc_type": term_data["amc_type"],
                    "is_active": True,
                    "is_default": term_data["is_default"],
                },
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"AMC Terms populated: {created_count} created, {updated_count} updated."
            )
        )
