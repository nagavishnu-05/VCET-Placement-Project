import React, { useState } from "react";
import { FaFileExcel, FaTimes } from "react-icons/fa";
import CustomDropdown from "../../../components/CustomDropdown";

const REPORT_TYPES = [
  { value: "complete", label: "Complete Student Details" },
  { value: "academic", label: "Academic Details" },
  { value: "placement", label: "Placement Details" },
  { value: "company_rounds", label: "Company Round Results" },
  { value: "technical", label: "Technical Profiles" },
];

const StudentExportModal = ({
  isOpen,
  onClose,
  onExport,
  totalCount = 0,
  filteredCount = 0,
  isFiltered = false,
  isExporting = false,
  defaultReportType = "complete",
}) => {
  const [reportType, setReportType] = useState(defaultReportType);
  const [scope, setScope] = useState(isFiltered ? "filtered" : "all");

  if (!isOpen) return null;

  const showScopeChoice = isFiltered && filteredCount !== totalCount;
  const activeScope = showScopeChoice ? scope : "all";
  const countLabel = activeScope === "filtered" ? filteredCount : totalCount;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.55)",
        backdropFilter: "blur(3px)",
        zIndex: 1200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "430px",
          background: "#ffffff",
          borderRadius: "14px",
          boxShadow: "0 24px 60px rgba(15, 23, 42, 0.25)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.95rem 1.2rem",
            borderBottom: "1px solid #e5e7eb",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <FaFileExcel style={{ color: "#15803d", fontSize: "1.05rem" }} />
            <h3 id="export-modal-title" style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
              Export Excel Report
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              cursor: "pointer",
              padding: "0.2rem",
              fontSize: "1rem",
              display: "inline-flex",
            }}
          >
            <FaTimes />
          </button>
        </div>

        <div style={{ padding: "1.15rem 1.2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.4rem" }}>
              Report Type
            </label>
            <CustomDropdown
              fullWidth
              height="40px"
              value={reportType}
              onChange={(val) => setReportType(val)}
              options={REPORT_TYPES}
              ariaLabel="Select Excel report type"
            />
          </div>

          {showScopeChoice && (
            <div>
              <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.4rem" }}>
                Export Scope
              </div>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem", color: "#1e293b", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="exportScope"
                    value="all"
                    checked={activeScope === "all"}
                    onChange={() => setScope("all")}
                  />
                  All Students ({totalCount})
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem", color: "#1e293b", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name="exportScope"
                    value="filtered"
                    checked={activeScope === "filtered"}
                    onChange={() => setScope("filtered")}
                  />
                  Filtered Students ({filteredCount})
                </label>
              </div>
            </div>
          )}

          <div
            style={{
              padding: "0.55rem 0.8rem",
              borderRadius: "8px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: "0.82rem",
              color: "#475569",
            }}
          >
            Exporting <strong style={{ color: "#0f172a" }}>{countLabel}</strong> student
            {countLabel === 1 ? "" : "s"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "0.6rem",
            padding: "0.85rem 1.2rem",
            borderTop: "1px solid #e5e7eb",
            background: "#f8fafc",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            style={{
              padding: "0.48rem 0.95rem",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              fontSize: "0.84rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isExporting || countLabel === 0}
            onClick={() => onExport({ reportType, scope: activeScope })}
            style={{
              padding: "0.48rem 1rem",
              borderRadius: "8px",
              border: "none",
              background: countLabel === 0 ? "#94a3b8" : "#15803d",
              color: "#ffffff",
              fontSize: "0.84rem",
              fontWeight: 600,
              cursor: countLabel === 0 ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <FaFileExcel />
            {isExporting ? "Exporting..." : "Export"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentExportModal;
