import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Edit2, Trash2, Check, AlertCircle } from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";

export default function AmcTermsSelector({
  amcId = null,
  amcType = "comprehensive",
  selectedTerms = [],
  setSelectedTerms,
  baseApi,
  token,
}) {
  const [masterTerms, setMasterTerms] = useState([]);
  const [contractTerms, setContractTerms] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingTerm, setEditingTerm] = useState(null);
  const [customTerm, setCustomTerm] = useState({ title: "", content: "", sequence: 1 });
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickTerm, setQuickTerm] = useState({ title: "", content: "", is_default: true });

  const authToken =
    token ||
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    "";

  const headers = { Authorization: `Bearer ${authToken}` };

  const fetchMasterTerms = async () => {
    try {
      const res = await axios.get(`${baseApi}/api/amc/terms/?is_active=true`, { headers });
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setMasterTerms(data);

      if (!amcId && setSelectedTerms && selectedTerms.length === 0) {
        const defaults = data
          .filter((t) => t.is_default && (t.amc_type === "all" || t.amc_type === amcType))
          .map((t) => t.id);
        setSelectedTerms(defaults);
      }
    } catch (err) {
      console.error("Failed to fetch AMC master terms:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchContractTerms = async () => {
    if (!amcId) return;
    try {
      const res = await axios.get(`${baseApi}/api/amc/amc-terms/?amc_contract=${amcId}`, { headers });
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setContractTerms(data);
      if (setSelectedTerms) {
        setSelectedTerms(data.filter((t) => t.master_term).map((t) => t.master_term));
      }
    } catch (err) {
      console.error("Failed to fetch AMC contract terms:", err);
    }
  };

  useEffect(() => {
    fetchMasterTerms();
  }, [baseApi]);

  useEffect(() => {
    if (amcId) {
      fetchContractTerms();
    } else {
      setContractTerms([]);
    }
  }, [amcId]);

  const handleToggleTerm = (termId) => {
    if (!setSelectedTerms) return;
    setSelectedTerms((prev) =>
      prev.includes(termId) ? prev.filter((id) => id !== termId) : [...prev, termId]
    );
  };

  const handleApplyDefaults = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();

    if (!amcId) {
      const defaults = masterTerms
        .filter((t) => t.is_default && (t.amc_type === "all" || t.amc_type === amcType))
        .map((t) => t.id);
      setSelectedTerms?.(defaults);
      return;
    }

    const res = await Swal.fire({
      title: "Apply Default AMC Terms?",
      text: "This will replace the current terms on this AMC contract with the active default AMC terms.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Apply Defaults",
    });
    if (!res.isConfirmed) return;

    try {
      await axios.post(`${baseApi}/api/amc/amc-terms/apply-defaults/`, { amc_contract: amcId }, { headers });
      await fetchContractTerms();
      Swal.fire({ icon: "success", text: "Default AMC terms applied", timer: 1200, showConfirmButton: false });
    } catch (err) {
      console.error("Error applying default AMC terms:", err);
      Swal.fire("Error", "Failed to apply default AMC terms", "error");
    }
  };

  const handleSaveSelectedToContract = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (!amcId) return;
    try {
      await axios.post(
        `${baseApi}/api/amc/amc-terms/bulk-create/`,
        {
          amc_contract: amcId,
          terms: selectedTerms.map((id, idx) => ({ master_term: id, sequence: idx + 1 })),
        },
        { headers }
      );
      await fetchContractTerms();
      Swal.fire({ icon: "success", text: "AMC terms updated", timer: 1200, showConfirmButton: false });
    } catch (err) {
      console.error("Error saving AMC terms:", err);
      Swal.fire("Error", "Failed to save AMC terms", "error");
    }
  };

  const handleUpdateCustomTerm = async () => {
    if (!editingTerm) return;
    try {
      await axios.patch(
        `${baseApi}/api/amc/amc-terms/${editingTerm.id}/`,
        { ...customTerm, is_customized: true },
        { headers }
      );
      setEditingTerm(null);
      await fetchContractTerms();
      Swal.fire({ icon: "success", text: "Term updated", timer: 1100, showConfirmButton: false });
    } catch (err) {
      console.error("Error updating AMC term:", err);
      Swal.fire("Error", "Failed to update term", "error");
    }
  };

  const handleDeleteContractTerm = async (termId) => {
    try {
      await axios.delete(`${baseApi}/api/amc/amc-terms/${termId}/`, { headers });
      await fetchContractTerms();
    } catch (err) {
      console.error("Error removing AMC term:", err);
      Swal.fire("Error", "Failed to remove term", "error");
    }
  };

  const handleCreateQuickTerm = async () => {
    if (!quickTerm.title.trim() || !quickTerm.content.trim()) {
      Swal.fire("Validation", "Title and Content are required for a new AMC term", "warning");
      return;
    }
    try {
      const nextSeq = masterTerms.length > 0 ? Math.max(...masterTerms.map((t) => t.sequence || 0)) + 1 : 1;
      const res = await axios.post(
        `${baseApi}/api/amc/terms/`,
        {
          title: quickTerm.title.trim(),
          content: quickTerm.content.trim(),
          sequence: nextSeq,
          amc_type: "all",
          is_active: true,
          is_default: quickTerm.is_default,
        },
        { headers }
      );
      const created = res.data;
      setMasterTerms((prev) => [...prev, created]);
      setSelectedTerms?.((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
      if (amcId) {
        await axios.post(
          `${baseApi}/api/amc/amc-terms/`,
          {
            amc_contract: amcId,
            master_term: created.id,
            title: created.title,
            content: created.content,
            sequence: (contractTerms.length || 0) + 1,
            is_customized: false,
          },
          { headers }
        );
        await fetchContractTerms();
      }
      setQuickTerm({ title: "", content: "", is_default: true });
      setShowQuickAdd(false);
    } catch (err) {
      console.error("Failed to create quick AMC term:", err);
      Swal.fire("Error", "Failed to create AMC term", "error");
    }
  };

  const displayCount = amcId && contractTerms.length > 0 ? contractTerms.length : selectedTerms.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">AMC Terms &amp; Conditions</h3>
          <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold rounded-full">
            {displayCount} selected
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setExpanded(true);
              setShowQuickAdd((prev) => !prev);
            }}
            className="px-2.5 py-1 text-xs font-semibold border border-blue-200 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 flex items-center gap-1"
          >
            <Plus size={14} /> Add New Term
          </button>
          <button
            type="button"
            onClick={handleApplyDefaults}
            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 bg-white text-slate-700 rounded hover:bg-slate-100"
          >
            Apply Defaults
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            className="p-1 hover:bg-slate-200 rounded text-slate-600"
            aria-label="Toggle AMC terms selection"
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
          {showQuickAdd && (
            <div className="bg-white border border-blue-200 rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold text-blue-900">Create New AMC Term</div>
              <input
                type="text"
                placeholder="Term Heading (e.g. RESPONSIBILITIES OF NNIT)"
                value={quickTerm.title}
                onChange={(e) => setQuickTerm((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-500"
              />
              <textarea
                rows={4}
                placeholder="Clause details (use a), b), c) for numbered sub-clauses)..."
                value={quickTerm.content}
                onChange={(e) => setQuickTerm((prev) => ({ ...prev, content: e.target.value }))}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-500"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={quickTerm.is_default}
                    onChange={(e) => setQuickTerm((prev) => ({ ...prev, is_default: e.target.checked }))}
                  />
                  Include by default in future AMCs
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(false)}
                    className="px-2.5 py-1 text-xs border border-slate-300 rounded hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateQuickTerm}
                    className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 font-semibold"
                  >
                    Save &amp; Select
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-xs text-slate-500 py-2">Loading AMC terms...</div>
          ) : amcId && contractTerms.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              <div className="p-2.5 bg-blue-50 border border-blue-200 rounded flex items-start gap-2 text-xs text-blue-800">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{contractTerms.length} terms attached to this AMC contract (you can customize per contract).</span>
              </div>
              {contractTerms.map((term) => (
                <div key={term.id} className="bg-white border border-slate-200 rounded-lg p-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <div className="text-xs font-bold text-slate-800">
                        {term.sequence}. {term.title}
                        {term.is_customized && (
                          <span className="ml-2 px-1.5 py-0.5 bg-purple-100 text-purple-700 text-[10px] rounded">
                            Customized
                          </span>
                        )}
                      </div>
                      {editingTerm?.id === term.id ? (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={customTerm.title}
                            onChange={(e) => setCustomTerm((p) => ({ ...p, title: e.target.value }))}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                          <textarea
                            rows={4}
                            value={customTerm.content}
                            onChange={(e) => setCustomTerm((p) => ({ ...p, content: e.target.value }))}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={handleUpdateCustomTerm}
                              className="px-2.5 py-1 bg-blue-600 text-white rounded text-xs flex items-center gap-1"
                            >
                              <Check size={13} /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTerm(null)}
                              className="px-2.5 py-1 border border-slate-300 rounded text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 whitespace-pre-line">
                          {term.content}
                        </p>
                      )}
                    </div>
                    {!editingTerm && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTerm(term);
                            setCustomTerm({
                              title: term.title,
                              content: term.content,
                              sequence: term.sequence,
                            });
                          }}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteContractTerm(term.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {masterTerms.map((term) => (
                <label
                  key={term.id}
                  className="flex items-start gap-2.5 p-2 bg-white border border-slate-200 rounded hover:bg-blue-50/40 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedTerms.includes(term.id)}
                    onChange={() => handleToggleTerm(term.id)}
                    className="mt-0.5 h-4 w-4 text-blue-600 rounded border-gray-300"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {term.sequence}. {term.title}
                      </span>
                      {term.is_default && (
                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] rounded font-semibold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {term.content}
                    </p>
                  </div>
                </label>
              ))}
              {amcId && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSelectedToContract}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-semibold hover:bg-blue-700"
                  >
                    Save Selected Terms to Contract
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
