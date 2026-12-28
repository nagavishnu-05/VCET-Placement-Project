import React, { useState, useRef, useEffect } from "react";
import { FaChevronDown, FaCheck } from "react-icons/fa";

/**
 * Reusable custom dropdown replacing raw native OS <select> menus.
 * Supports options as [{ value, label }] or string[].
 */
const CustomDropdown = ({
  options = [],
  value,
  onChange,
  placeholder = "Select...",
  disabled = false,
  id,
  ariaLabel,
  height = "36px",
  minWidth = "130px",
  fullWidth = false,
  compact = false,
  menuAlign = "left",
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const normalized = options.map((opt) =>
    typeof opt === "object" && opt !== null
      ? { value: opt.value, label: opt.label }
      : { value: opt, label: String(opt) }
  );

  const selected = normalized.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        display: fullWidth ? "block" : "inline-block",
        width: fullWidth ? "100%" : undefined,
        minWidth: fullWidth ? undefined : minWidth,
      }}
    >
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        style={{
          width: "100%",
          height: compact ? "30px" : height,
          padding: compact ? "0 0.65rem" : "0 0.8rem",
          borderRadius: compact ? "6px" : "8px",
          border: open ? "1px solid #2563eb" : "1px solid #cbd5e1",
          boxShadow: open ? "0 0 0 3px rgba(37, 99, 235, 0.14)" : "0 1px 2px rgba(15, 23, 42, 0.04)",
          backgroundColor: disabled ? "#f8fafc" : "#ffffff",
          color: disabled ? "#94a3b8" : selected ? "#1e293b" : "#64748b",
          fontSize: compact ? "0.8rem" : "0.85rem",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.6rem",
          cursor: disabled ? "not-allowed" : "pointer",
          transition: "border-color 0.16s ease, box-shadow 0.16s ease",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
          {selected ? selected.label : placeholder}
        </span>
        <FaChevronDown
          style={{
            fontSize: compact ? "0.65rem" : "0.7rem",
            color: open ? "#2563eb" : "#475569",
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.18s ease, color 0.16s ease",
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 5px)",
            left: menuAlign === "right" ? "auto" : 0,
            right: menuAlign === "right" ? 0 : "auto",
            minWidth: "100%",
            maxHeight: "220px",
            overflowY: "auto",
            backgroundColor: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            boxShadow: "0 12px 28px rgba(15, 23, 42, 0.14)",
            padding: "4px",
            zIndex: 1500,
          }}
        >
          {normalized.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  padding: compact ? "0.38rem 0.6rem" : "0.48rem 0.7rem",
                  borderRadius: "7px",
                  border: "none",
                  backgroundColor: isSelected ? "#eff6ff" : "transparent",
                  color: isSelected ? "#1d4ed8" : "#1e293b",
                  fontSize: compact ? "0.8rem" : "0.84rem",
                  fontWeight: isSelected ? 600 : 500,
                  cursor: "pointer",
                  textAlign: "left",
                  whiteSpace: "nowrap",
                  transition: "background-color 0.12s ease, color 0.12s ease",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = "#f1f5f9";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <span>{opt.label}</span>
                {isSelected && (
                  <FaCheck style={{ fontSize: "0.7rem", color: "#2563eb", flexShrink: 0 }} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;
