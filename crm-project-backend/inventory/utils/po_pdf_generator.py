import base64
import logging
import os
import re
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.template.loader import render_to_string

try:
    from weasyprint import HTML
except Exception:  # pragma: no cover - depends on OS native libs
    HTML = None

logger = logging.getLogger(__name__)

_BASE64_LOGO_CACHE = None
_BASE64_HEADER_CACHE = None
_BASE64_SIGNATURE_CACHE = None

# Company ("ORDER BY") defaults sourced from existing NNIT PDF templates & header artwork
COMPANY_INFO = {
    "name": "NNIT Car Parking Systems Pvt. Ltd.",
    "tagline": "Nilesh Nirman Innovative Technologies",
    "address_line1": "Survey No 37, Ground Floor, Flat No 1, Ruturaj Society,",
    "address_line2": "Nr. Vitthal Mandir, Karve Nagar, Pune - 411052, Maharashtra",
    "gstin": "27AAKCN3873B1ZE",
    "pan": "AAKCN3873B",
    "state_code": "27",
    "email": "info@nnitcarparking.in",
    "phone": "+91 9518377159",
    "website": "www.nnitcarparking.in",
    "state": "Maharashtra",
    "country": "India",
}


def _load_cached_image_b64(cache_name, candidate_names):
    for name in candidate_names:
        path = os.path.join(settings.BASE_DIR, "static", "images", name)
        if os.path.exists(path):
            try:
                with open(path, "rb") as f:
                    return base64.b64encode(f.read()).decode("utf-8")
            except Exception as exc:
                logger.warning("Could not load %s (%s): %s", cache_name, path, exc)
    return ""


def _get_base64_logo():
    """Return cached base64-encoded NNIT SVG logo for inline data URI rendering."""
    global _BASE64_LOGO_CACHE
    if _BASE64_LOGO_CACHE is None:
        _BASE64_LOGO_CACHE = _load_cached_image_b64("logo", ["logo-nnit.svg", "logo.svg"])
    return _BASE64_LOGO_CACHE


def _get_base64_header():
    """Return cached base64-encoded NNIT letterhead banner (heder.jpg)."""
    global _BASE64_HEADER_CACHE
    if _BASE64_HEADER_CACHE is None:
        _BASE64_HEADER_CACHE = _load_cached_image_b64("header", ["heder.jpg", "heder_opt.jpg"])
    return _BASE64_HEADER_CACHE


def _get_base64_signature():
    """Return cached base64-encoded authorized signature image (sign.png)."""
    global _BASE64_SIGNATURE_CACHE
    if _BASE64_SIGNATURE_CACHE is None:
        _BASE64_SIGNATURE_CACHE = _load_cached_image_b64(
            "signature", ["sign.png", "signature.png"]
        )
    return _BASE64_SIGNATURE_CACHE


def _fmt_inr(value):
    """Format a number in Indian comma notation with 2 decimal places."""
    try:
        num = Decimal(str(value or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    except Exception:
        num = Decimal("0.00")

    sign = "-" if num < 0 else ""
    num = abs(num)
    int_part = int(num)
    dec_part = int((num - int_part) * 100)

    s = str(int_part)
    if len(s) > 3:
        last3 = s[-3:]
        rest = s[:-3]
        groups = []
        while len(rest) > 2:
            groups.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.append(rest)
        groups.reverse()
        s = ",".join(groups) + "," + last3

    return f"{sign}{s}.{dec_part:02d}"


def _fmt_qty(value):
    """Format quantity cleanly (strip trailing .00 for whole numbers)."""
    try:
        d = Decimal(str(value or 0)).normalize()
        # Avoid scientific notation on values like 100
        s = format(d, "f")
        return s
    except Exception:
        return str(value or 0)


def _fmt_rate_pct(value):
    """Format tax/discount percentage cleanly (e.g. 18%, 9%, 12.5%)."""
    try:
        d = Decimal(str(value or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if d == d.to_integral_value():
            return f"{int(d)}%"
        return f"{d.normalize():f}%"
    except Exception:
        return "0%"


def _fmt_date(value):
    """Format date as 'JAN 18, 2026' matching the PO template style."""
    if not value:
        return "—"
    try:
        return value.strftime("%b %d, %Y").upper()
    except Exception:
        return str(value)


def _amount_in_words(amount):
    """Convert INR amount into clean Indian English words."""
    try:
        from num2words import num2words

        amt = Decimal(str(amount or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        rupees = int(amt)
        paise = int((amt - rupees) * 100)

        words = num2words(rupees, lang="en_IN").replace(",", "").title()
        words = re.sub(r"\s+", " ", words).strip()
        if paise > 0:
            paise_words = num2words(paise, lang="en_IN").replace(",", "").title()
            paise_words = re.sub(r"\s+", " ", paise_words).strip()
            return f"{words} Rupees And {paise_words} Paise Only"
        return f"{words} Rupees Only"
    except Exception:
        return f"Rupees {_fmt_inr(amount)} Only"


def _derive_pan_from_gstin(gstin):
    gstin_clean = (gstin or "").strip().upper()
    if len(gstin_clean) >= 12:
        return gstin_clean[2:12]
    return ""


def _build_vendor_address(vendor):
    if not vendor:
        return ""
    parts = []
    addr = (vendor.address or "").strip().rstrip(",")
    city = (vendor.city or "").strip()
    state = (vendor.state or "").strip()
    if addr:
        parts.append(addr)
    loc_parts = []
    if city and city.lower() not in addr.lower():
        loc_parts.append(city)
    if state and state.lower() not in addr.lower():
        loc_parts.append(state)
    if loc_parts:
        parts.append(", ".join(loc_parts))
    return parts


def _build_warehouse_address(warehouse):
    if not warehouse:
        return ""
    parts = []
    for val in (warehouse.address, warehouse.city, warehouse.state):
        cleaned = (val or "").strip().rstrip(",")
        if cleaned and cleaned.lower() not in ", ".join(parts).lower():
            parts.append(cleaned)
    return ", ".join(parts)


def build_po_pdf_context(po):
    """Build template context for the styled Purchase Order PDF."""
    raw_items = list(po.items.select_related("product", "product__uom").all())

    items = []
    gross_subtotal = Decimal("0.00")
    total_qty = Decimal("0.00")
    total_taxable = Decimal("0.00")
    total_cgst = Decimal("0.00")
    total_sgst = Decimal("0.00")
    total_line_amount = Decimal("0.00")

    for idx, item in enumerate(raw_items, start=1):
        qty = Decimal(str(item.ordered_quantity or 0))
        rate = Decimal(str(item.unit_price or 0))
        disc_pct = Decimal(str(item.discount_percent or 0))
        tax_rate = Decimal(str(item.tax_rate if item.tax_rate is not None else 18))

        gross = (qty * rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        stored_taxable = Decimal(str(item.taxable_amount or 0))
        if stored_taxable > 0:
            taxable = stored_taxable.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            discount_amt = (gross * disc_pct / Decimal("100")).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            taxable = (gross - discount_amt).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        stored_gst = Decimal(str(item.gst_amount or 0))
        if stored_gst > 0 or tax_rate == 0:
            gst_amt = stored_gst.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            gst_amt = (taxable * tax_rate / Decimal("100")).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )

        cgst = (gst_amt / Decimal("2")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        sgst = (gst_amt - cgst).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        stored_total = Decimal(str(item.total_price or 0))
        if stored_total > 0:
            amount = stored_total.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            amount = (taxable + gst_amt).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        gross_subtotal += gross
        total_qty += qty
        total_taxable += taxable
        total_cgst += cgst
        total_sgst += sgst
        total_line_amount += amount

        product = item.product
        hsn = (getattr(product, "hsn_code", "") or "").strip() or "—"
        sku = (getattr(product, "sku", "") or "").strip()
        uom = (item.uom or (product.uom.code if product and product.uom else "NOS")).strip()

        items.append({
            "index": idx,
            "name": product.name if product else "Item",
            "sku": sku,
            "uom": uom,
            "hsn": hsn,
            "qty_display": _fmt_qty(qty),
            "rate_fmt": _fmt_inr(rate),
            "discount_pct": disc_pct,
            "discount_pct_fmt": _fmt_rate_pct(disc_pct),
            "gst_pct_fmt": _fmt_rate_pct(tax_rate),
            "half_gst_pct_fmt": _fmt_rate_pct(tax_rate / Decimal("2")),
            "taxable_fmt": _fmt_inr(taxable),
            "sgst_fmt": _fmt_inr(sgst),
            "cgst_fmt": _fmt_inr(cgst),
            "amount_fmt": _fmt_inr(amount),
        })

    # Reconcile totals with stored PO fields while handling legacy records cleanly
    discount_amount = max(
        Decimal("0.00"),
        (gross_subtotal - total_taxable).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
    )
    discount_pct_label = ""
    if discount_amount > 0 and gross_subtotal > 0:
        eff_pct = (discount_amount / gross_subtotal * Decimal("100")).quantize(
            Decimal("0.1"), rounding=ROUND_HALF_UP
        )
        discount_pct_label = _fmt_rate_pct(eff_pct)

    stored_subtotal = Decimal(str(po.subtotal or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    taxable_total = total_taxable if total_taxable > 0 else stored_subtotal
    sub_total_display = gross_subtotal if gross_subtotal > 0 else taxable_total

    stored_cgst = Decimal(str(po.cgst_amount or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    stored_sgst = Decimal(str(po.sgst_amount or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    stored_tax = Decimal(str(po.tax_amount or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    if stored_cgst > 0 or stored_sgst > 0:
        cgst_total = stored_cgst
        sgst_total = stored_sgst
    elif stored_tax > 0:
        cgst_total = (stored_tax / Decimal("2")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        sgst_total = (stored_tax - cgst_total).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    else:
        cgst_total = total_cgst
        sgst_total = total_sgst

    stored_total = Decimal(str(po.total_amount or 0)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    grand_total = stored_total if stored_total > 0 else (taxable_total + cgst_total + sgst_total)

    vendor = po.vendor
    warehouse = po.warehouse

    vendor_gstin = (vendor.gstin if vendor else "") or ""
    vendor_pan = (vendor.pan if vendor else "") or _derive_pan_from_gstin(vendor_gstin)
    vendor_state_code = vendor_gstin[:2] if len(vendor_gstin) >= 2 and vendor_gstin[:2].isdigit() else ""
    vendor_address_lines = _build_vendor_address(vendor)
    total_gst = (cgst_total + sgst_total).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    place_of_supply = (
        (warehouse.state if warehouse and warehouse.state else "")
        or (vendor.state if vendor and vendor.state else "")
        or COMPANY_INFO["state"]
    )

    delivery_warehouse_address = _build_warehouse_address(warehouse)

    payment_terms = (
        (vendor.payment_terms if vendor and vendor.payment_terms else "")
        or (f"Net {vendor.credit_days} Days" if vendor and vendor.credit_days else "")
        or "Net 30 Days"
    )

    terms = [
        f"Payment Terms: {payment_terms} from receipt of valid tax invoice and accepted material.",
        "Please quote the Purchase Order number on all invoices, delivery challans, and correspondence.",
        "Goods supplied are subject to quality inspection and verification at the delivery warehouse.",
    ]

    notes_text = (po.notes or "").strip()
    if not notes_text:
        if po.reference_project:
            notes_text = (
                f"Material requested for project/reference: {po.reference_project.strip()}. "
                "Please include a valid tax invoice and delivery challan with the shipment."
            )
        else:
            notes_text = (
                "Please ensure timely delivery along with a valid tax invoice, delivery challan, "
                "and applicable test/warranty certificates."
            )

    status_key = (getattr(po, "status", "") or "").lower()
    status_styles = {
        "completed": {"bg": "#dcfce7", "color": "#166534", "border": "#bbf7d0"},
        "sent": {"bg": "#dbeafe", "color": "#1e40af", "border": "#bfdbfe"},
        "partially_received": {"bg": "#fef3c7", "color": "#92400e", "border": "#fde68a"},
        "draft": {"bg": "#f1f5f9", "color": "#475569", "border": "#cbd5e1"},
        "cancelled": {"bg": "#fee2e2", "color": "#991b1b", "border": "#fecaca"},
    }
    status_badge = status_styles.get(
        status_key, {"bg": "#f1f5f9", "color": "#334155", "border": "#cbd5e1"}
    )

    order_dt = getattr(po, "order_date", None)
    if order_dt:
        fy_start = order_dt.year if order_dt.month >= 4 else order_dt.year - 1
        fiscal_year = f"FY {fy_start}-{str(fy_start + 1)[-2:]}"
    else:
        fiscal_year = ""

    return {
        "po": po,
        "po_number": po.po_number,
        "fiscal_year": fiscal_year,
        "status_display": po.get_status_display() if hasattr(po, "get_status_display") else po.status,
        "status_badge": status_badge,
        "issue_date_fmt": _fmt_date(po.order_date),
        "due_date_fmt": _fmt_date(po.expected_delivery_date),
        "reference_project": (po.reference_project or "").strip(),
        "company": COMPANY_INFO,
        "logo_base64": _get_base64_logo(),
        "header_base64": _get_base64_header(),
        "signature_base64": _get_base64_signature(),
        "vendor": vendor,
        "vendor_name": vendor.name if vendor else "—",
        "vendor_address_lines": vendor_address_lines,
        "vendor_gstin": vendor_gstin or "—",
        "vendor_pan": vendor_pan or "—",
        "vendor_state_code": vendor_state_code,
        "vendor_contact_person": (vendor.contact_person if vendor else "") or "",
        "vendor_phone": (vendor.phone if vendor else "") or "",
        "vendor_email": (vendor.email if vendor else "") or "",
        "warehouse_name": warehouse.name if warehouse else "",
        "warehouse_address": delivery_warehouse_address,
        "place_of_supply": place_of_supply,
        "country_of_supply": COMPANY_INFO["country"],
        "items": items,
        "total_qty_fmt": _fmt_qty(total_qty),
        "sub_total_fmt": _fmt_inr(sub_total_display),
        "has_discount": discount_amount > 0,
        "discount_pct_label": discount_pct_label,
        "discount_fmt": _fmt_inr(discount_amount),
        "taxable_total_fmt": _fmt_inr(taxable_total),
        "cgst_total_fmt": _fmt_inr(cgst_total),
        "sgst_total_fmt": _fmt_inr(sgst_total),
        "total_gst_fmt": _fmt_inr(total_gst),
        "grand_total_fmt": _fmt_inr(grand_total),
        "amount_in_words": _amount_in_words(grand_total),
        "terms": terms,
        "notes_text": notes_text,
        "payment_terms": payment_terms,
    }


def generate_po_pdf(po, base_url=None):
    """Render Purchase Order HTML template to PDF bytes via WeasyPrint."""
    if HTML is None:
        raise RuntimeError("WeasyPrint is not available on this server.")
    context = build_po_pdf_context(po)
    html_string = render_to_string("pdf/purchase_order.html", context)
    return HTML(string=html_string, base_url=base_url).write_pdf()
