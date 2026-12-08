import logging
import threading
from django.apps import apps
from django.core.management import call_command
from django.db import connection

logger = logging.getLogger(__name__)

_SCHEMA_LOCK = threading.Lock()
_SCHEMA_VERIFIED = False


def _get_missing_inventory_schema():
    """
    Inspect the active database and return (missing_tables, missing_columns)
    for all models in the 'inventory' app.
    """
    existing_tables = set(connection.introspection.table_names())
    models = list(apps.get_app_config("inventory").get_models())
    missing_tables = []
    missing_columns = []

    with connection.cursor() as cursor:
        for model in models:
            table = model._meta.db_table
            if table not in existing_tables:
                missing_tables.append(model)
                continue
            existing_cols = {
                col.name for col in connection.introspection.get_table_description(cursor, table)
            }
            for field in model._meta.local_concrete_fields:
                if field.column not in existing_cols:
                    missing_columns.append((model, field))

    return missing_tables, missing_columns


def ensure_inventory_schema(force=False):
    """
    Ensure every table and column defined in inventory.models exists on the active DB.
    Runs at most once per worker process (fast no-op when schema matches).
    If migrations were skipped on deployment or failed midway on MySQL,
    runs `migrate inventory` and repairs any remaining missing tables/columns.
    """
    global _SCHEMA_VERIFIED
    if _SCHEMA_VERIFIED and not force:
        return

    with _SCHEMA_LOCK:
        if _SCHEMA_VERIFIED and not force:
            return

        missing_tables, missing_columns = _get_missing_inventory_schema()
        if not missing_tables and not missing_columns:
            _SCHEMA_VERIFIED = True
            return

        # 1. Try running Django migrations cleanly first
        try:
            call_command("migrate", "inventory", interactive=False, verbosity=0)
        except Exception as exc:
            logger.warning("migrate inventory fell back to schema_editor repair: %s", exc)

        # 2. Repair any still-missing tables or columns directly
        missing_tables, missing_columns = _get_missing_inventory_schema()
        if missing_tables or missing_columns:
            with connection.schema_editor() as editor:
                for model in missing_tables:
                    try:
                        editor.create_model(model)
                    except Exception as exc:
                        logger.warning("Failed creating table %s: %s", model._meta.db_table, exc)

                for model, field in missing_columns:
                    try:
                        editor.add_field(model, field)
                    except Exception as exc:
                        logger.warning(
                            "Failed adding column %s.%s: %s",
                            model._meta.db_table,
                            field.column,
                            exc,
                        )

        _SCHEMA_VERIFIED = True
