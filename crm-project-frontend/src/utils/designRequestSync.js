// Shared fetch, normalization, caching, and merge helpers for Design Drawings, Designer Queue, and Designer Send
import { getStoredToken } from "./auth";

const BACKEND_CACHE_KEY = "nnit_design_backend_cache";

function hasValidLeadId(val) {
  return (
    val !== null &&
    val !== undefined &&
    val !== "" &&
    val !== "null" &&
    val !== "undefined"
  );
}

/**
 * Safely compile site requirements from a backend lead and its followups.
 */
export function compileLeadRequirements(lead) {
  if (!lead || typeof lead !== "object") {
    return "Site Entrance CAD Layout & Specifications";
  }

  const parts = [];
  try {
    const rawMain = lead.site_requirement || lead.requirements_details || "";
    const mainReq = typeof rawMain === "string" ? rawMain.trim() : String(rawMain || "").trim();
    if (mainReq) {
      parts.push(`• Site Specs: ${mainReq}`);
    }

    const followups = Array.isArray(lead.followups) ? lead.followups : [];
    followups.forEach((fu) => {
      if (!fu || typeof fu !== "object") return;
      const details = [];

      if (fu.requirement_info && typeof fu.requirement_info === "object") {
        const ri = fu.requirement_info;
        const dims = [ri.site_length, ri.site_width, ri.site_height].filter(Boolean).join(" × ");
        if (dims) details.push(`Dimensions: ${dims} ft`);
        if (ri.preferred_parking_type) details.push(`Type: ${ri.preferred_parking_type}`);
        if (ri.automation_needed !== undefined || ri.automation_required !== undefined) {
          details.push(`Automation: ${ri.automation_needed || ri.automation_required ? "Yes" : "No"}`);
        }
        if (ri.cars_capacity || ri.cars_required) details.push(`Cars: ${ri.cars_capacity || ri.cars_required}`);
      }

      if (fu.qualifying_info && typeof fu.qualifying_info === "object") {
        const qi = fu.qualifying_info;
        if (qi.cars_required) details.push(`Cars: ${qi.cars_required}`);
        if (qi.car_type) details.push(`Car Type: ${qi.car_type}`);
        if (qi.pit_possible) details.push(`Pit: ${qi.pit_possible}`);
        if (qi.basement_available) details.push(`Basement: ${qi.basement_available}`);
        if (qi.site_challenges) details.push(`Challenges: ${qi.site_challenges}`);
      }

      if (fu.followup_summary) details.push(`Summary: ${fu.followup_summary}`);
      if (fu.discussion_notes) details.push(`Notes: ${fu.discussion_notes}`);
      if (fu.remarks) details.push(`Remarks: ${fu.remarks}`);

      if (details.length > 0) {
        parts.push(`• Followup: ${details.join(" | ")}`);
      }
    });
  } catch (err) {
    console.warn("Error compiling lead requirements:", err);
  }

  return parts.join("\n") || "Site Entrance CAD Layout & Specifications";
}

/**
 * Determine whether a backend lead belongs in the Design / Drawing workflow
 * (sent to designer, in queue, or previously completed).
 */
export function isBackendLeadDesignRequest(l) {
  if (!l || typeof l !== "object") return false;
  return Boolean(
    l.is_sent === true ||
    l.is_sent === 1 ||
    l.is_sent === "true" ||
    l.is_sent === "1" ||
    l.is_received === true ||
    l.is_received === 1 ||
    l.is_received === "true" ||
    l.is_received === "1" ||
    l.cad_file ||
    l.cad_file_name ||
    l.customer_layout ||
    l.customer_layout_url ||
    l.sent_to_designer === true ||
    (l.designer_status && l.designer_status !== "none")
  );
}

/**
 * Determine whether a localStorage design request entry should be shown
 * (sent requests, revisions, and old completed/attached drawings).
 */
export function isLocalDesignRequestVisible(r) {
  if (!r || typeof r !== "object") return false;
  if (
    r.is_sent === 1 ||
    r.is_sent === true ||
    r.is_sent === "1" ||
    r.is_sent === "true" ||
    r.is_received === 1 ||
    r.is_received === true ||
    r.is_received === "1" ||
    r.is_received === "true"
  ) {
    return true;
  }
  const st = String(r.status || "").toLowerCase();
  if (
    st === "pending_drawing" ||
    st === "revision_requested" ||
    st === "drawing_completed" ||
    st === "completed" ||
    st === "attached_to_quotation"
  ) {
    return true;
  }
  if (
    r.drawingUrl ||
    r.cad_file ||
    r.cad_file_name ||
    (Array.isArray(r.drawingFiles) && r.drawingFiles.length > 0)
  ) {
    return true;
  }
  return false;
}

/**
 * Normalize status consistently so completed/received/attached drawings are always recognized.
 */
export function normalizeDesignStatus(req) {
  if (!req || typeof req !== "object") return "pending_drawing";
  const raw = String(req.status || "").trim().toLowerCase();
  if (raw === "attached_to_quotation" || req.attachedToQuotation === true) {
    return "attached_to_quotation";
  }
  const isReceived =
    req.is_received === true ||
    req.is_received === 1 ||
    req.is_received === "true" ||
    req.is_received === "1";

  if (raw === "revision_requested" && !isReceived) {
    return "revision_requested";
  }

  const hasDrawingFiles = Array.isArray(req.drawingFiles) && req.drawingFiles.length > 0;
  if (
    raw === "drawing_completed" ||
    raw === "completed" ||
    isReceived ||
    Boolean(req.drawingUrl) ||
    Boolean(req.cad_file) ||
    Boolean(req.cad_file_name) ||
    hasDrawingFiles
  ) {
    return "drawing_completed";
  }

  return "pending_drawing";
}

export function isDesignRequestCompleted(req) {
  const st = normalizeDesignStatus(req);
  return st === "drawing_completed" || st === "attached_to_quotation";
}

export function readCachedBackendLeads() {
  try {
    const raw = JSON.parse(localStorage.getItem(BACKEND_CACHE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function writeCachedBackendLeads(leads) {
  if (!Array.isArray(leads)) return;
  try {
    const sanitized = leads.slice(0, 500).map((l) => {
      if (!l || typeof l !== "object") return l;
      const copy = { ...l };
      if (
        typeof copy.customer_layout_url === "string" &&
        copy.customer_layout_url.startsWith("data:") &&
        copy.customer_layout_url.length > 1000
      ) {
        copy.customer_layout_url = "";
      }
      return copy;
    });
    localStorage.setItem(BACKEND_CACHE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors on cache
  }
}

/**
 * Fetch ALL sent & completed design leads from the backend.
 * 1. Tries fast dedicated /lead/lead/design-requests/ endpoint.
 * 2. If unavailable or slow (e.g. older backend with N+1 queries), streams paginated /lead/lead/
 *    in small batches (page_size=50, falling back to 20 if needed) and invokes onProgress(list)
 *    as each page arrives so the UI updates progressively without timing out.
 */
export async function fetchDesignLeadsFromBackend({ baseApi, token, onProgress } = {}) {
  const rawBase = String(baseApi || import.meta.env.VITE_BASE_API_URL || "").replace(/\/$/, "");
  const authToken = token || getStoredToken();

  if (!rawBase || !authToken) {
    return { backendLeads: [], ok: false, error: null };
  }

  const headers = { Authorization: `Bearer ${authToken}` };

  const fetchJsonWithTimeout = async (url, timeoutMs = 15000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers, signal: controller.signal });
      let data = null;
      if (res.ok) {
        data = await res.json();
      }
      return { res, data };
    } finally {
      clearTimeout(timer);
    }
  };

  // On Windows, localhost can hang on IPv6 ::1 if server only binds IPv4 127.0.0.1
  const candidateBases = [rawBase];
  if (/^http:\/\/localhost(:\d+)?$/i.test(rawBase)) {
    candidateBases.push(rawBase.replace(/^http:\/\/localhost/i, "http://127.0.0.1"));
  }

  for (const cleanBase of candidateBases) {
    // 1. Fast dedicated endpoint returning all design requests (pending + old completed)
    try {
      const { res: fastRes, data } = await fetchJsonWithTimeout(
        `${cleanBase}/lead/lead/design-requests/`,
        15000
      );
      if (fastRes.ok) {
        const list = Array.isArray(data) ? data : data?.results || [];
        writeCachedBackendLeads(list);
        if (typeof onProgress === "function") onProgress(list);
        return { backendLeads: list, ok: true, error: null };
      }
      if (fastRes.status === 401 || fastRes.status === 403) {
        return { backendLeads: [], ok: false, error: `HTTP ${fastRes.status}` };
      }
    } catch (err) {
      // If localhost timed out or refused and we have 127.0.0.1 candidate, try 127.0.0.1 next
      if (cleanBase !== candidateBases[candidateBases.length - 1] && err?.name === "AbortError") {
        continue;
      }
    }

    // 2. Progressive small-page fallback (page_size=50 -> 20) so older backends never time out on N+1 queries
    for (const pageSize of [50, 20]) {
      try {
        const collected = [];
        let nextUrl = `${cleanBase}/lead/lead/?design_only=true&page_size=${pageSize}`;
        let pageCount = 0;
        const MAX_PAGES = 30;

        while (nextUrl && pageCount < MAX_PAGES) {
          pageCount += 1;
          const { res, data } = await fetchJsonWithTimeout(nextUrl, 20000);
          if (!res.ok) {
            const filtered = collected.filter(isBackendLeadDesignRequest);
            if (filtered.length > 0) writeCachedBackendLeads(filtered);
            return {
              backendLeads: filtered,
              ok: collected.length > 0,
              error: collected.length > 0 ? null : `HTTP ${res.status}`,
            };
          }
          if (Array.isArray(data)) {
            collected.push(...data);
            nextUrl = null;
          } else {
            const results = Array.isArray(data?.results) ? data.results : [];
            collected.push(...results);
            const filteredSoFar = collected.filter(isBackendLeadDesignRequest);
            if (typeof onProgress === "function" && filteredSoFar.length > 0) {
              onProgress(filteredSoFar);
            }
            nextUrl = data?.next || null;
            if (nextUrl && nextUrl.startsWith("/")) {
              nextUrl = `${cleanBase}${nextUrl}`;
            }
          }
        }

        const filtered = collected.filter(isBackendLeadDesignRequest);
        writeCachedBackendLeads(filtered);
        if (typeof onProgress === "function") onProgress(filtered);
        return {
          backendLeads: filtered,
          ok: true,
          error: null,
        };
      } catch (err) {
        const isAbort = err?.name === "AbortError";
        if (isAbort && pageSize === 50) {
          // Retry with smaller page size (20) before failing
          continue;
        }
        if (cleanBase !== candidateBases[candidateBases.length - 1]) {
          break;
        }
        console.warn("Backend lead fetch failed, using cached/local requests:", err);
        return {
          backendLeads: [],
          ok: false,
          error: isAbort ? "Server is taking too long to respond" : err?.message || "Network error",
        };
      }
    }
  }

  return { backendLeads: [], ok: false, error: "Could not reach backend server" };
}

/**
 * Safely read localStorage design requests.
 */
export function readLocalDesignRequests() {
  try {
    const raw = JSON.parse(localStorage.getItem("nnit_design_requests") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/**
 * Map a single backend lead into the normalized UI design request object.
 */
export function mapBackendLeadToDesignRequest(l) {
  const rawCo = String(l.company_name || l.customer_name || l.customer?.name || "Client").trim() || "Client";
  const coName = rawCo.toLowerCase().startsWith("m/s.") ? rawCo : `M/s. ${rawCo}`;

  const rawContact = String(l.contact_person_name || l.customer_name || "Contact").trim() || "Contact";
  const contactPerson = /^(ms\.|mr\.|mrs\.)/i.test(rawContact) ? rawContact : `MS. ${rawContact}`;

  const contactNumber = String(
    l.contact_person_number || l.customer_contact || l.customer?.contact_number || "—"
  );

  const proj = String(l.project_name || l.company_name || "N/A");
  const loc = String(
    l.site_location || l.project_adderess || l.customer_address || l.customer?.site_address || "N/A"
  );
  const reqs = compileLeadRequirements(l);

  const isCompleted = Boolean(
    l.cad_file ||
    l.cad_file_name ||
    l.is_received === true ||
    l.is_received === 1 ||
    l.is_received === "true" ||
    l.is_received === "1"
  );

  const custLayoutName = l.customer_layout_name || (l.customer_layout ? "Customer Layout" : "") || "";
  const custLayoutUrl = l.customer_layout_url || l.customer_layout || "";

  const salesPerson =
    l.assign_to_details?.full_name ||
    l.assign_to_details?.first_name ||
    l.creatd_by_details?.full_name ||
    l.creatd_by_details?.first_name ||
    l.assigned_to_details?.username ||
    l.created_by_details?.full_name ||
    "Sales Person";

  let sentDt = l.date || "Recent";
  if (l.created_at) {
    try {
      sentDt = new Date(l.created_at).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      sentDt = l.date || "Recent";
    }
  }

  return {
    id: `LEAD-${l.id}`,
    reqNo: `DS-${l.id}`,
    leadId: l.id,
    assigned_to_id: l.assign_to ?? null,
    assign_to: l.assign_to ?? null,
    created_by: l.creatd_by ?? null,
    salutation: "M/s.",
    clientCoName: coName,
    customerName: coName,
    projectName: proj,
    companyName: proj,
    projectAddress: loc,
    location: loc,
    contactPersonSalutation: "MS.",
    contactPerson: contactPerson,
    contactNumber: contactNumber,
    requirements: reqs,
    quantity: "As per STD",
    remark: l.remarks || "-",
    customerLayoutName: custLayoutName,
    customerLayoutUrl: custLayoutUrl,
    salesPersonName: salesPerson,
    salesPersonEmail: l.assign_to_details?.email || l.creatd_by_details?.email || "",
    sentDate: sentDt,
    status: isCompleted ? "drawing_completed" : "pending_drawing",
    is_sent: 1,
    is_received: isCompleted ? 1 : 0,
    current_version: 1,
    versions: [],
    drawingFiles: [],
    change_notes: "",
    drawingTitle: l.cad_file_name || "",
    drawingSpecs: "",
    fileName: l.cad_file_name || "",
    fileType: "autocad",
    drawingUrl: l.cad_file || "",
    cad_file: l.cad_file || "",
    cad_file_name: l.cad_file_name || "",
    designerNotes: "",
    _sortTs: l.updated_at ? Date.parse(l.updated_at) || 0 : l.created_at ? Date.parse(l.created_at) || 0 : Number(l.id) || 0,
  };
}

/**
 * Merge backend leads and localStorage requests with proper deduplication
 * so that all backend requests (including old completed ones) AND local revisions/uploads appear accurately.
 */
export function mergeDesignRequests({
  backendLeads = [],
  localReqs = [],
  currentRole = "sales",
  currentUserName = "",
} = {}) {
  const mergedMap = new Map();
  const aliasToCanonical = new Map();

  const registerAliases = (canonicalKey, item) => {
    aliasToCanonical.set(canonicalKey.toLowerCase(), canonicalKey);
    if (item.id) aliasToCanonical.set(String(item.id).toLowerCase(), canonicalKey);
    if (item.reqNo) aliasToCanonical.set(String(item.reqNo).toLowerCase(), canonicalKey);
    if (hasValidLeadId(item.leadId)) {
      aliasToCanonical.set(`lead-${item.leadId}`.toLowerCase(), canonicalKey);
      aliasToCanonical.set(`ds-${item.leadId}`.toLowerCase(), canonicalKey);
      aliasToCanonical.set(String(item.leadId).toLowerCase(), canonicalKey);
    }
  };

  // 1. Add all backend design requests first
  (Array.isArray(backendLeads) ? backendLeads : []).forEach((l) => {
    if (!isBackendLeadDesignRequest(l)) return;
    const mapped = mapBackendLeadToDesignRequest(l);
    const canonicalKey = `lead-${l.id}`;
    mergedMap.set(canonicalKey, mapped);
    registerAliases(canonicalKey, mapped);
  });

  // 2. Merge localStorage requests (preserving local uploads, versions, revisions, and manual entries)
  (Array.isArray(localReqs) ? localReqs : []).forEach((r) => {
    if (!isLocalDesignRequestVisible(r)) return;

    const candidateKeys = [];
    if (hasValidLeadId(r.leadId)) {
      candidateKeys.push(`lead-${r.leadId}`, `ds-${r.leadId}`, String(r.leadId));
    }
    if (r.id) candidateKeys.push(String(r.id));
    if (r.reqNo) candidateKeys.push(String(r.reqNo));

    let canonicalKey = null;
    for (const k of candidateKeys) {
      const found = aliasToCanonical.get(k.toLowerCase());
      if (found) {
        canonicalKey = found;
        break;
      }
    }

    if (!canonicalKey) {
      canonicalKey = hasValidLeadId(r.leadId)
        ? `lead-${r.leadId}`
        : String(r.id || r.reqNo || `local-${mergedMap.size + 1}`);
    }

    const backendItem = mergedMap.get(canonicalKey);
    const resolvedSales =
      r.salesPersonName && r.salesPersonName !== "Sales Person"
        ? r.salesPersonName
        : currentRole === "sales" && currentUserName
        ? currentUserName
        : backendItem?.salesPersonName || r.salesPersonName || "Sales Person";

    const clientName = String(r.clientCoName || r.customerName || backendItem?.clientCoName || "Unknown Customer");
    const contactPerson = String(r.contactPerson || r.contact_person_name || backendItem?.contactPerson || "—");
    const projName = String(r.projectName || r.companyName || backendItem?.projectName || "N/A");
    const projLoc = String(r.projectAddress || r.location || backendItem?.projectAddress || "N/A");

    const preliminary = {
      ...(backendItem || {}),
      ...r,
      drawingFiles: Array.isArray(r.drawingFiles) && r.drawingFiles.length > 0 ? r.drawingFiles : backendItem?.drawingFiles || [],
      drawingUrl: r.drawingUrl || backendItem?.drawingUrl || "",
      cad_file: r.cad_file || backendItem?.cad_file || "",
      cad_file_name: r.cad_file_name || backendItem?.cad_file_name || "",
    };

    // Preserve backend completion if local copy was still pending_drawing
    let resolvedStatus = normalizeDesignStatus(preliminary);
    if (
      backendItem &&
      backendItem.status === "drawing_completed" &&
      String(r.status || "").toLowerCase() === "pending_drawing"
    ) {
      resolvedStatus = "drawing_completed";
    }

    const merged = {
      ...preliminary,
      id: backendItem?.id || r.id || `DS-${r.leadId || 101}`,
      reqNo: backendItem?.reqNo || r.reqNo || r.id || `DS-${r.leadId || 101}`,
      leadId: backendItem?.leadId ?? (hasValidLeadId(r.leadId) ? r.leadId : undefined),
      salutation: r.salutation || backendItem?.salutation || "M/s.",
      clientCoName: clientName,
      customerName: clientName,
      projectName: projName,
      companyName: projName,
      projectAddress: projLoc,
      location: projLoc,
      contactPersonSalutation: r.contactPersonSalutation || backendItem?.contactPersonSalutation || "MS.",
      contactPerson: contactPerson,
      contactNumber: String(r.contactNumber || r.contact_person_number || backendItem?.contactNumber || "—"),
      requirements: r.requirements || backendItem?.requirements || "Site Entrance CAD Drawing & Specs",
      quantity: r.quantity || backendItem?.quantity || "As per STD",
      remark: r.remark || backendItem?.remark || "-",
      customerLayoutName: r.customerLayoutName || backendItem?.customerLayoutName || "",
      customerLayoutUrl: r.customerLayoutUrl || backendItem?.customerLayoutUrl || "",
      salesPersonName: resolvedSales,
      salesPersonEmail: r.salesPersonEmail || backendItem?.salesPersonEmail || "",
      sentDate: r.sentDate || backendItem?.sentDate || new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
      status: resolvedStatus,
      is_sent: 1,
      is_received:
        resolvedStatus === "drawing_completed" || resolvedStatus === "attached_to_quotation"
          ? 1
          : r.is_received ?? backendItem?.is_received ?? 0,
      current_version: r.current_version || (r.versions?.length || backendItem?.current_version || 1),
      versions: Array.isArray(r.versions) && r.versions.length > 0 ? r.versions : backendItem?.versions || [],
      change_notes: r.change_notes || "",
      drawingTitle: r.drawingTitle || backendItem?.drawingTitle || "",
      drawingSpecs: r.drawingSpecs || "",
      fileName: r.fileName || backendItem?.fileName || "",
      fileType: r.fileType || backendItem?.fileType || "autocad",
      designerNotes: r.designerNotes || "",
      _sortTs: backendItem?._sortTs || (r.sentDate ? Date.parse(r.sentDate) || 0 : 0),
    };

    mergedMap.set(canonicalKey, merged);
    registerAliases(canonicalKey, merged);
  });

  return Array.from(mergedMap.values()).sort((a, b) => (b._sortTs || 0) - (a._sortTs || 0));
}

/**
 * Synchronously build initial design requests from cached backend leads + localStorage
 * so pages render immediately on mount without blank loading screens.
 */
export function getInitialDesignRequests({ currentRole = "sales", currentUserName = "" } = {}) {
  return mergeDesignRequests({
    backendLeads: readCachedBackendLeads(),
    localReqs: readLocalDesignRequests(),
    currentRole,
    currentUserName,
  });
}
