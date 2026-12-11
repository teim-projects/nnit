import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Select from "react-select";

/**
 * Reusable searchable select built on react-select.
 * Keeps typed search text visible while typing and runs debounced (250ms)
 * server-side lookups with AbortController cancellation.
 */
export default function SearchableSelect({
  value = "",
  selectedLabel = "",
  onChange,
  loadOptions = null,
  options: staticOptions = [],
  placeholder = "Type to search...",
  noOptionsMessage = "No matching records found",
  isDisabled = false,
  isClearable = true,
  required = false,
  debounceMs = 250,
  loadOnMount = true,
  className = "",
  name = "",
}) {
  const [options, setOptions] = useState(staticOptions);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCache, setSelectedCache] = useState(null);

  const timerRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (!loadOptions) {
      setOptions(staticOptions);
    }
  }, [staticOptions, loadOptions]);

  const executeLookup = useCallback(
    async (queryText) => {
      if (!loadOptions) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);

      try {
        const result = await loadOptions(queryText, { signal: controller.signal });
        if (!controller.signal.aborted && Array.isArray(result)) {
          setOptions(result);
        }
      } catch (err) {
        if (err?.name !== "AbortError" && err?.code !== "ERR_CANCELED") {
          console.error("SearchableSelect lookup error:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [loadOptions]
  );

  useEffect(() => {
    if (loadOptions && loadOnMount) {
      executeLookup("");
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [loadOptions, loadOnMount, executeLookup]);

  const scheduleLookup = useCallback(
    (queryText) => {
      if (!loadOptions) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        executeLookup(queryText);
      }, debounceMs);
    },
    [loadOptions, debounceMs, executeLookup]
  );

  const mergedOptions = useMemo(() => {
    const base = Array.isArray(options) ? options : [];
    if (
      value !== "" &&
      value !== null &&
      value !== undefined &&
      !base.some((opt) => String(opt.value) === String(value))
    ) {
      if (selectedCache && String(selectedCache.value) === String(value)) {
        return [selectedCache, ...base];
      }
      if (selectedLabel) {
        return [{ value, label: selectedLabel }, ...base];
      }
    }
    return base;
  }, [options, value, selectedCache, selectedLabel]);

  const selectedOption = useMemo(() => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "object" && "value" in value) return value;
    return (
      mergedOptions.find((opt) => String(opt.value) === String(value)) ||
      (selectedLabel ? { value, label: selectedLabel } : null)
    );
  }, [mergedOptions, value, selectedLabel]);

  const handleInputChange = (val, meta) => {
    if (meta.action === "input-change") {
      setInputValue(val);
      if (loadOptions) {
        scheduleLookup(val);
      }
    } else if (meta.action === "clear") {
      setInputValue("");
      if (loadOptions) {
        scheduleLookup("");
      }
    }
    return val;
  };

  const handleSelectChange = (opt) => {
    setSelectedCache(opt || null);
    setInputValue("");
    if (onChange) {
      onChange(opt ? opt.value : "", opt || null);
    }
  };

  const customStyles = useMemo(
    () => ({
      control: (base, state) => ({
        ...base,
        minHeight: "38px",
        borderRadius: "0.5rem",
        borderColor: state.isFocused ? "#6366f1" : "#e2e8f0",
        boxShadow: state.isFocused ? "0 0 0 2px rgba(99, 102, 241, 0.2)" : "none",
        fontSize: "0.875rem",
        backgroundColor: isDisabled ? "#f8fafc" : "#ffffff",
        "&:hover": {
          borderColor: state.isFocused ? "#6366f1" : "#cbd5e1",
        },
      }),
      menu: (base) => ({
        ...base,
        zIndex: 9999,
        fontSize: "0.875rem",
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
    [isDisabled]
  );

  return (
    <div className={className}>
      <Select
        name={name}
        value={selectedOption}
        inputValue={inputValue}
        onInputChange={handleInputChange}
        onChange={handleSelectChange}
        onMenuOpen={() => {
          if (loadOptions && options.length === 0 && !loading) {
            executeLookup(inputValue);
          }
        }}
        options={mergedOptions}
        isLoading={loading}
        isDisabled={isDisabled}
        isClearable={isClearable}
        placeholder={placeholder}
        noOptionsMessage={() => (loading ? "Searching..." : noOptionsMessage)}
        filterOption={loadOptions ? () => true : undefined}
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
