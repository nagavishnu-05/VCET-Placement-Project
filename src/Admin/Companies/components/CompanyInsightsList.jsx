import React, { useState } from "react";
import { FaEye, FaFileExcel, FaCheck, FaTimes } from "react-icons/fa";
import axios from "axios";
import * as XLSX from "xlsx";
import Loader from "../../../components/Loader";
import { API_BASE_URL } from "../../../config/api";
import { sanitizeExportRow } from "../../../utils/excelExportSafety";

const CompanyInsightsList = ({
  companies,
  companyRoundStats,
  setSelectedAnalyticsCompany,
  setShowCompanyAnalytics,
  year
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const handleExportRoundDetails = async (company) => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/shortlist/getshortlist/${year}/${company._id}`);
      const shortlisted = res.data || [];
      const totalRounds = company.rounds || 0;

      const exportRows = shortlisted
        .filter((entry) => entry.studentId)
        .sort((a, b) =>
          String(a.studentId?.studentRegisterNumber ?? "").localeCompare(
            String(b.studentId?.studentRegisterNumber ?? ""),
            undefined,
            { numeric: true }
          )
        )
        .map((entry, idx) => {
          const student = entry.studentId || {};
          const row = {
            "S. No.": idx + 1,
            "Reg. No.": student.studentRegisterNumber ?? "",
            Name: student.studentName || "Unknown",
          };
          for (let i = 1; i <= totalRounds; i++) {
            const key = `round${i}`;
            const val = entry.rounds?.[key];
            row[`Round ${i}`] =
              val === true || val === "selected" || val === "Accepted" || val === "accepted"
                ? "Selected"
                : val === false || val === "rejected"
                ? "Rejected"
                : "Pending";
          }
          row["Final Status"] = entry.finalResult === true ? "Selected" : "Rejected";
          row["Role / Outcome"] = entry.studentRole || "";
          row["Recruitment Type"] = company.recruitmentType || "On Campus";
          if (company.ctc) row["CTC (LPA)"] = company.ctc;
          return sanitizeExportRow(row);
        });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Round Details");
      const fileName = `${company.name} - Round Details.xlsx`;
      XLSX.writeFile(wb, fileName);
    } catch (err) {
      console.error("Failed to export round details:", err);
      alert("Failed to export round details. Check console for details.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: "0.95rem",
        alignItems: "start",
      }}
    >
      {companies.map((company) => {
        const stats = companyRoundStats[company._id] || { rounds: {}, totalStudents: 0 };
        const roundEntries = Object.entries(stats.rounds);
        return (
          <div
            key={company._id}
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "14px",
              padding: "0.95rem 1.05rem",
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
              minWidth: 0,
              boxSizing: "border-box",
            }}
          >
            {/* Header with wrapped company name + pinned action icons */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: "0.98rem",
                  fontWeight: 700,
                  color: "#182334",
                  lineHeight: 1.25,
                  minWidth: 0,
                  wordBreak: "break-word",
                }}
              >
                {company.name.toUpperCase()}
              </h3>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem", flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedAnalyticsCompany(company);
                    setShowCompanyAnalytics(true);
                  }}
                  title="View Company Analytics"
                  aria-label={`View analytics for ${company.name}`}
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: "4px", display: "inline-flex" }}
                >
                  <FaEye style={{ width: "16px", height: "16px", color: "#2563eb" }} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExportRoundDetails(company);
                  }}
                  title="Export Round Details to Excel"
                  aria-label={`Export round details for ${company.name}`}
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: "4px", display: "inline-flex" }}
                >
                  <FaFileExcel style={{ width: "16px", height: "16px", color: "#15803d" }} />
                </button>
              </div>
            </div>

            {/* Compact metadata + inline Total Students badge */}
            <div style={{ fontSize: "0.8rem", color: "#475569", display: "flex", flexDirection: "column", gap: "0.25rem", lineHeight: 1.3 }}>
              <div style={{ wordBreak: "break-word" }}>
                <strong style={{ color: "#1e293b" }}>Position:</strong> {company.position || "—"}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.35rem" }}>
                <span>
                  <strong style={{ color: "#1e293b" }}>Date:</strong> {company.interviewDate || "—"}
                </span>
                <span
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    padding: "0.14rem 0.5rem",
                    borderRadius: "999px",
                    background: "#eff6ff",
                    color: "#1e40af",
                    border: "1px solid #bfdbfe",
                    whiteSpace: "nowrap",
                  }}
                >
                  Total: {stats.totalStudents}
                </span>
              </div>
            </div>

            {/* Compact Round Progress Cards */}
            {roundEntries.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.42rem", marginTop: "0.15rem" }}>
                {roundEntries.map(([roundKey, roundStats]) => {
                  const selected = Number(roundStats.selected || 0);
                  const rejected = Number(roundStats.rejected || 0);
                  const total = selected + rejected;
                  const selPct = total > 0 ? (selected / total) * 100 : 0;
                  const rejPct = total > 0 ? (rejected / total) * 100 : 0;
                  const label = roundKey.replace(/^round/i, "Round ");
                  const displayLabel = label.charAt(0).toUpperCase() + label.slice(1);

                  return (
                    <div
                      key={roundKey}
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                        padding: "0.42rem 0.6rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.3rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem" }}>
                        <span style={{ fontWeight: 600, color: "#1e293b" }}>{displayLabel}</span>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem", fontWeight: 700 }}>
                          <span style={{ color: "#15803d", display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                            {selected} <FaCheck style={{ fontSize: "0.65rem" }} />
                          </span>
                          <span style={{ color: "#dc2626", display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
                            {rejected} <FaTimes style={{ fontSize: "0.68rem" }} />
                          </span>
                        </div>
                      </div>
                      <div
                        style={{
                          width: "100%",
                          height: "6px",
                          borderRadius: "999px",
                          background: "#cbd5e1",
                          overflow: "hidden",
                          display: "flex",
                        }}
                      >
                        {total > 0 && (
                          <>
                            <div
                              style={{
                                width: `${selPct}%`,
                                height: "100%",
                                background: "#16a34a",
                              }}
                            />
                            <div
                              style={{
                                width: `${rejPct}%`,
                                height: "100%",
                                background: "#ef4444",
                              }}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: "0.78rem", color: "#64748b", padding: "0.25rem 0" }}>
                No round records yet.
              </div>
            )}
          </div>
        );
      })}
      {isLoading && <Loader message="Exporting data..." />}
    </div>
  );
};

export default CompanyInsightsList;
