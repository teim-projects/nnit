import html
import re
from datetime import datetime
from decimal import Decimal
from django.template.loader import render_to_string

from quotation.utils.pdf_generator import (
    _amount_in_words,
    _fmt_inr,
    _get_base64_logo,
    _get_base64_watermark,
    _render_html_to_pdf,
)


ROMAN_NUMERALS = ["II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"]


def _format_ordinal_date(date_obj):
    if not date_obj:
        return "—"
    return date_obj.strftime("%d/%m/%Y")


def _format_long_date(date_obj):
    if not date_obj:
        return "—"
    return date_obj.strftime("%d %B %Y")


def _format_year_range(start_date, end_date):
    if start_date and end_date:
        return f"{start_date.strftime('%Y')}-{end_date.strftime('%y')}"
    if start_date:
        return f"{start_date.strftime('%Y')}-{str(start_date.year + 1)[-2:]}"
    now = datetime.now()
    return f"{now.year}-{str(now.year + 1)[-2:]}"


def _bold_important_phrases(escaped_text):
    """Highlight legally important terms, dates, amounts, and party names in bold."""
    patterns = [
        r"(Rs\.\s*[0-9,]+(?:\.\d{2})?/-?\s*(?:\([^)]+\))?)",
        r"(@\s*\d+(?:\.\d+)?%\s*per annum)",
        r"(\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b)",
        r"(\b(?:sixty\s*\(60\)|60|thirty\s*\(30\)|30|Twelve\s*\(12\))\s*(?:days'?|months?)\b)",
        r"(\b(?:EQUIPMENT|CUSTOMER|NNIT|PUNE|EXCLUSIONS)\b)",
    ]
    combined = re.compile("|".join(patterns))
    return combined.sub(lambda m: f"<strong>{m.group(0)}</strong>", escaped_text)


def _parse_clauses(content_text):
    """
    Split a term's plain text into lettered clauses (a), b), ...) when present,
    preserving hanging-indented roman sub-clauses (i), ii), ...) and bold headings.
    """
    raw = (content_text or "").strip()
    if not raw:
        return []

    # If the content already contains HTML tags, render as a single block
    if "<p" in raw.lower() or "<br" in raw.lower() or "<div" in raw.lower():
        return [{"label": "", "items": [{"type": "html", "html": raw}]}]

    lines = raw.splitlines()
    clauses = []
    current_label = ""
    current_lines = []
    clause_re = re.compile(r"^([a-z]\))\s*(.*)$")
    sub_clause_re = re.compile(r"^([ivx]+\))\s*(.*)$")

    def flush_clause():
        if not current_label and not current_lines:
            return
        items = []
        for idx, line in enumerate(current_lines):
            stripped = line.strip()
            if not stripped:
                continue
            sub_match = sub_clause_re.match(stripped)
            if sub_match:
                items.append({
                    "type": "sub",
                    "label": sub_match.group(1),
                    "html": _bold_important_phrases(html.escape(sub_match.group(2))),
                })
            elif idx == 0 and re.match(r"^[A-Z0-9\s,'\"&()/-]{4,}$", stripped):
                items.append({
                    "type": "heading",
                    "html": f"<strong>{html.escape(stripped)}</strong>",
                })
            else:
                items.append({
                    "type": "para",
                    "html": _bold_important_phrases(html.escape(stripped)),
                })
        clauses.append({
            "label": current_label,
            "items": items or [{"type": "para", "html": "&nbsp;"}],
        })

    for line in lines:
        m = clause_re.match(line.strip())
        if m:
            flush_clause()
            current_label = m.group(1)
            current_lines = [m.group(2)] if m.group(2) else []
        else:
            current_lines.append(line)

    flush_clause()

    if not clauses:
        items = [
            {"type": "para", "html": _bold_important_phrases(html.escape(l.strip()))}
            for l in lines if l.strip()
        ]
        return [{"label": "", "items": items}]

    return clauses


def _inject_placeholders(text, replacements):
    result = text or ""
    for key, val in replacements.items():
        result = result.replace(key, str(val))
    return result


def build_amc_pdf_context(contract):
    from amc.terms_models import AMCContractTerms, AMCTermsMaster, ensure_default_amc_terms

    ensure_default_amc_terms()

    try:
        customer = contract.customer
    except Exception:
        customer = None
    start_date = contract.start_date
    end_date = contract.end_date
    agreement_date_obj = start_date or (contract.created_at.date() if contract.created_at else datetime.now().date())

    units_count = int(contract.units_count or 1)
    if units_count < 1:
        units_count = 1

    amc_type = (contract.amc_type or "non_comprehensive").lower()
    covered_parts_qs = (
        list(contract.covered_parts.all().order_by("id"))
        if amc_type == "comprehensive" and getattr(contract, "pk", None)
        else []
    )
    covered_parts_ctx = []
    parts_total = Decimal("0.00")
    for idx, part in enumerate(covered_parts_qs, start=1):
        p_qty = Decimal(str(part.quantity or 0))
        p_unit = Decimal(str(part.unit_price or 0))
        p_total = Decimal(str(part.total_price or 0))
        if p_total <= 0 and p_qty > 0 and p_unit > 0:
            p_total = p_qty * p_unit
        parts_total += p_total
        qty_display = int(p_qty) if p_qty == int(p_qty) else p_qty
        covered_parts_ctx.append({
            "index": idx,
            "part_name": part.part_name,
            "qty_fmt": str(qty_display),
            "unit_price_fmt": _fmt_inr(p_unit),
            "total_price_fmt": _fmt_inr(p_total),
        })

    annual_val = Decimal(str(contract.annual_value or 0))
    base_service_val = Decimal(str(getattr(contract, "base_service_amount", 0) or 0))
    if covered_parts_ctx:
        if base_service_val <= 0 and annual_val >= parts_total:
            base_service_val = annual_val - parts_total
        subtotal = base_service_val + parts_total
        equipment_row_amount = base_service_val
        per_unit_rate = (base_service_val / Decimal(units_count)) if base_service_val > 0 else Decimal("0.00")
    else:
        per_unit_rate = Decimal(str(contract.per_unit_rate or 0))
        if per_unit_rate <= 0 and annual_val > 0:
            per_unit_rate = annual_val / Decimal(units_count)
        subtotal = annual_val if annual_val > 0 else (per_unit_rate * Decimal(units_count))
        equipment_row_amount = subtotal

    gst_pct = Decimal(str(contract.gst_percent or 0))
    if gst_pct > 0:
        gst_amount = (subtotal * gst_pct) / Decimal("100")
        total_cost = subtotal + gst_amount
        gst_row_label = f"GST {int(gst_pct) if gst_pct == int(gst_pct) else gst_pct}%"
        gst_amount_fmt = _fmt_inr(gst_amount)
        tax_label = "Excluding tax"
    else:
        gst_amount = Decimal("0.00")
        total_cost = subtotal
        gst_row_label = "GST 18%"
        gst_amount_fmt = "Nill"
        tax_label = "Including tax"

    if amc_type == "comprehensive":
        title_line1 = "AGREEMENT FOR COMPREHENSIVE"
        title_line2 = "MAINTENANCE"
    elif amc_type == "warranty":
        title_line1 = "AGREEMENT FOR 1-YEAR WARRANTY"
        title_line2 = "MAINTENANCE"
    else:
        title_line1 = "AGREEMENT FOR NON-COMPREHENSIVE"
        title_line2 = "MAINTENANCE"

    cust_name = (
        getattr(customer, "name", None)
        or getattr(customer, "poc_name", None)
        or f"Customer #{contract.customer_id}"
    )
    site_addr = (
        contract.site_address
        or contract.default_customer_address
        or getattr(customer, "site_address", None)
        or getattr(customer, "address", None)
        or ""
    )
    city = getattr(customer, "site_city", None) or getattr(customer, "city", None) or ""
    pincode = getattr(customer, "site_pin_code", None) or getattr(customer, "pin_code", None) or ""
    addr_parts = [part.strip() for part in [cust_name, contract.project_name, site_addr, city, pincode] if part and str(part).strip()]
    customer_site_details = " ".join(addr_parts).upper()

    customer_gst = (contract.gst_number or getattr(customer, "gst", None) or "").strip().upper()

    # Load attached AMC terms; fallback to default master terms if none attached
    contract_pk = getattr(contract, "pk", None)
    attached_terms = (
        list(AMCContractTerms.objects.filter(amc_contract_id=contract_pk).order_by("sequence"))
        if contract_pk
        else []
    )
    if not attached_terms:
        attached_terms = list(
            AMCTermsMaster.objects.filter(is_active=True, is_default=True)
            .filter(amc_type__in=["all", amc_type])
            .order_by("sequence")
        )
        if not attached_terms:
            attached_terms = list(AMCTermsMaster.objects.filter(is_active=True).order_by("sequence"))

    total_cost_words = _amount_in_words(total_cost)
    replacements = {
        "{{START_DATE}}": _format_long_date(start_date),
        "{{END_DATE}}": _format_long_date(end_date),
        "{{TOTAL_COST}}": _fmt_inr(total_cost),
        "{{AMOUNT_IN_WORDS}}": total_cost_words,
        "{{CUSTOMER_NAME}}": cust_name,
        "{{CONTRACT_ID}}": contract.contract_id or f"AMC-{contract.id}",
    }

    terms_sections = []
    for idx, term in enumerate(attached_terms):
        roman = ROMAN_NUMERALS[idx] if idx < len(ROMAN_NUMERALS) else str(idx + 2)
        populated_content = _inject_placeholders(term.content, replacements)
        terms_sections.append({
            "roman": roman,
            "title": term.title,
            "clauses": _parse_clauses(populated_content),
        })

    ref_no = contract.contract_id or f"NNIT/AMC/{contract.id:02d}"
    if not ref_no.upper().startswith("NNIT/"):
        ref_no = f"NNIT/{ref_no}"

    return {
        "contract": contract,
        "ref_no": ref_no,
        "agreement_date": _format_ordinal_date(agreement_date_obj),
        "agreement_title_line1": title_line1,
        "agreement_title_line2": title_line2,
        "company_gst": "27AAKCN3873B1ZE",
        "state_code": (contract.state_code or "27").strip(),
        "sac_code": (contract.sac_code or "998718").strip(),
        "customer_site_details": customer_site_details,
        "customer_gst": customer_gst,
        "customer_signatory_name": cust_name.upper(),
        "product_name": contract.product or "Car Parking System",
        "units_count": units_count,
        "start_date_str": _format_ordinal_date(start_date),
        "end_date_str": _format_ordinal_date(end_date),
        "per_unit_rate_fmt": _fmt_inr(per_unit_rate).replace(".00", ""),
        "equipment_row_amount_fmt": _fmt_inr(equipment_row_amount),
        "covered_parts": covered_parts_ctx,
        "parts_total_fmt": _fmt_inr(parts_total),
        "subtotal_fmt": _fmt_inr(subtotal),
        "gst_row_label": gst_row_label,
        "gst_amount_fmt": gst_amount_fmt,
        "total_cost_fmt": _fmt_inr(total_cost),
        "year_range_label": _format_year_range(start_date, end_date),
        "tax_label": tax_label,
        "terms_sections": terms_sections,
        "base64_logo": _get_base64_logo(),
        "base64_watermark": _get_base64_watermark(),
    }


def generate_amc_pdf(contract, base_url=None):
    context = build_amc_pdf_context(contract)
    html_string = render_to_string("pdf/amc_agreement.html", context)
    return _render_html_to_pdf(html_string, base_url=base_url)
