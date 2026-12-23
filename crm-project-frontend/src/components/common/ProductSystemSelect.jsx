import { useEffect, useMemo, useState } from "react";
import CreatableSelect from "react-select/creatable";
import { MdCategory } from "react-icons/md";

const normalize = (str) => String(str || "").trim().toLowerCase();

export default function ProductSystemSelect({
  value = "",
  onChange,
  baseApi,
  token,
  required = false,
  label = "Product / Equipment",
  placeholder = "Type or select product (e.g. Stack, Puzzle, or custom)...",
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const authToken =
    token ||
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    "";

  useEffect(() => {
    if (!baseApi) return;
    let active = true;
    const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};

    const loadProducts = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${baseApi}/api/services/service-requests/products-lookup/?limit=200`,
          { headers }
        );
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.results || [];
          setProducts(list);
        }
      } catch (err) {
        console.error("Failed to load products:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
    };
  }, [baseApi, authToken]);

  const options = useMemo(
    () =>
      products.map((p) => {
        const name = p.name || p.display_name;
        const catTag = p.category ? ` — ${p.category}` : "";
        const codeTag = p.code ? ` (${p.code})` : "";
        return {
          value: name,
          label: `${name}${catTag}${codeTag}`,
          raw: p,
        };
      }),
    [products]
  );

  const selectedOption = useMemo(() => {
    if (!value) return null;
    const match = options.find((o) => normalize(o.value) === normalize(value));
    return match || { value, label: value };
  }, [value, options]);

  const customStyles = useMemo(
    () => ({
      control: (base, state) => ({
        ...base,
        minHeight: "42px",
        borderRadius: "0.75rem",
        borderColor: state.isFocused ? "#6366f1" : "#e2e8f0",
        backgroundColor: state.isFocused ? "#ffffff" : "rgba(248, 250, 252, 0.5)",
        boxShadow: state.isFocused ? "0 0 0 3px rgba(99, 102, 241, 0.15)" : "none",
        fontSize: "0.875rem",
        "&:hover": {
          borderColor: state.isFocused ? "#6366f1" : "#cbd5e1",
        },
      }),
      menu: (base) => ({
        ...base,
        zIndex: 9999,
        fontSize: "0.875rem",
        borderRadius: "0.75rem",
        overflow: "hidden",
      }),
      menuPortal: (base) => ({
        ...base,
        zIndex: 99999,
      }),
      placeholder: (base) => ({
        ...base,
        color: "#94a3b8",
      }),
    }),
    []
  );

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
        <MdCategory className="w-3.5 h-3.5 text-indigo-600" />
        {label} {required && <span className="text-rose-500">*</span>}
      </label>

      <CreatableSelect
        isClearable
        isLoading={loading}
        options={options}
        value={selectedOption}
        placeholder={placeholder}
        formatCreateLabel={(inputVal) => `Add "${inputVal}"`}
        noOptionsMessage={() => "Type any product name to add it"}
        onChange={(opt) => onChange?.(opt ? opt.value : "")}
        onCreateOption={(inputVal) => {
          const trimmed = inputVal.trim();
          if (trimmed) onChange?.(trimmed);
        }}
        styles={customStyles}
        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
        menuPosition="fixed"
      />

      {required && (
        <input
          tabIndex={-1}
          autoComplete="off"
          style={{ opacity: 0, width: 1, height: 1, position: "absolute", pointerEvents: "none" }}
          value={value || ""}
          onChange={() => {}}
          required
        />
      )}
    </div>
  );
}
