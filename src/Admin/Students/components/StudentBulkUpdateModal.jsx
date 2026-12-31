import React, { useState, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaTimes, FaDownload } from "react-icons/fa";
import { API_BASE_URL, getAdminAuthHeaders } from "../../../config/api";
import {
  downloadStudentUpdateTemplate,
  downloadTechnicalProfileUpdateTemplate,
  parseStudentUpdatesFromFile,
} from "../../../utils/excelTemplates";

const StudentBulkUpdateModal = ({ isOpen, onClose, year, onSuccess }) => {
  const fileRef = useRef(null);
  const [activeTab, setActiveTab] = useState("academic"); // "academic" | "technical"
  const [fileName, setFileName] = useState("");
  const [detectedColumns, setDetectedColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [warningDrafts, setWarningDrafts] = useState({});
  const [fixingKey, setFixingKey] = useState(null);

  if (!isOpen) return null;

  const isTechnicalTab = activeTab === "technical";

  const resetAll = () => {
    setFileName("");
    setDetectedColumns([]);
    setRows([]);
    setPreview(null);
    setIsParsing(false);
    setIsApplying(false);
    setWarningDrafts({});
    setFixingKey(null);
  };

  const handleTabSwitch = (nextTab) => {
    if (nextTab === activeTab || isApplying) return;
    resetAll();
    setActiveTab(nextTab);
  };

  const handleClose = () => {
    if (isApplying) return;
    resetAll();
    onClose();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsParsing(true);
    try {
      const parsed = await parseStudentUpdatesFromFile(file);
      if (parsed.rows.length === 0) {
        toast.warn("No student rows found in the uploaded file.");
        return;
      }

      const res = await axios.post(
        `${API_BASE_URL}/api/student/bulk-update-preview`,
        { year, rows: parsed.rows },
        { headers: getAdminAuthHeaders() }
      );

      setFileName(file.name);
      setDetectedColumns(parsed.detectedColumns);
      setRows(parsed.rows);
      setPreview(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || "Failed to parse student update file");
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview || rows.length === 0) return;
    if (preview.invalidEntries?.length > 0 || preview.conflicts?.length > 0) {
      toast.error("Please fix invalid or conflicting entries before applying.");
      return;
    }
    if ((preview.changedStudentsCount || 0) === 0) {
      toast.info("No changes to apply.");
      handleClose();
      return;
    }

    setIsApplying(true);
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/student/bulk-update`,
        { year, rows },
        { headers: getAdminAuthHeaders() }
      );
      const warnCount = preview.warnings?.length || 0;
      toast.success(
        `Updated ${res.data?.updatedCount ?? 0} student(s) (${res.data?.unchangedCount ?? 0} unchanged${warnCount > 0 ? `, ${warnCount} invalid link(s) skipped` : ""}).`
      );
      resetAll();
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to apply bulk student updates");
    } finally {
      setIsApplying(false);
    }
  };

  const refreshPreview = async (nextRows) => {
    const res = await axios.post(
      `${API_BASE_URL}/api/student/bulk-update-preview`,
      { year, rows: nextRows },
      { headers: getAdminAuthHeaders() }
    );
    setRows(nextRows);
    setPreview(res.data);
    return res.data;
  };

  const handleApplyWarningFix = async (w) => {
    const key = `${w.registerNumber}::${w.field}`;
    const nextVal = String(warningDrafts[key] ?? "").trim();
    if (!nextVal) {
      toast.warn("Enter a valid profile URL or username first.");
      return;
    }

    setFixingKey(key);
    try {
      const nextRows = rows.map((row) => {
        const reg = String(row.registerNumber ?? "").trim().replace(/\.0+$/, "");
        if (reg !== String(w.registerNumber).trim()) return row;
        return {
          ...row,
          updates: {
            ...(row.updates || {}),
            [w.field]: nextVal,
          },
        };
      });

      const updatedPreview = await refreshPreview(nextRows);
      const stillWarned = (updatedPreview.warnings || []).some(
        (item) => item.registerNumber === w.registerNumber && item.field === w.field
      );
      if (stillWarned) {
        toast.warn(`That ${w.label} value is still invalid. Please check the URL or username.`);
      } else {
        setWarningDrafts((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
        toast.success(`Updated ${w.label} for ${w.studentName || w.registerNumber} and removed from warnings.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update link");
    } finally {
      setFixingKey(null);
    }
  };

  const handleRemoveWarning = async (w) => {
    const key = `${w.registerNumber}::${w.field}`;
    setFixingKey(key);
    try {
      const nextRows = rows.map((row) => {
        const reg = String(row.registerNumber ?? "").trim().replace(/\.0+$/, "");
        if (reg !== String(w.registerNumber).trim()) return row;
        const nextUpdates = { ...(row.updates || {}) };
        delete nextUpdates[w.field];
        return { ...row, updates: nextUpdates };
      });
      await refreshPreview(nextRows);
      setWarningDrafts((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to remove warning");
    } finally {
      setFixingKey(null);
    }
  };

  const hasBlockers =
    (preview?.invalidEntries?.length || 0) > 0 || (preview?.conflicts?.length || 0) > 0;
  const hasWarnings = (preview?.warnings?.length || 0) > 0;
  const flatFieldChanges = (preview?.changes || []).flatMap((stu) =>
    (stu.fieldChanges || []).map((fc) => ({
      key: `${stu.studentId}-${fc.field}`,
      regNo: stu.studentRegisterNumber,
      name: stu.studentName,
      label: fc.label,
      prev: fc.previousValue === null || fc.previousValue === undefined || fc.previousValue === "" ? "—" : String(fc.previousValue),
      next: String(fc.nextValue),
    }))
  );

  return (
    <div className="admin-modal-overlay" style={{ zIndex: 1300 }} onClick={handleClose}>
      <div
        className="admin-modal-content"
        style={{ maxWidth: "740px", width: "95%", maxHeight: "88vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal-header">
          <h2>Import Student Updates</h2>
          <button type="button" className="admin-modal-close" onClick={handleClose} disabled={isApplying}>
            <FaTimes />
          </button>
        </div>

        <div style={{ padding: "1.1rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.85rem" }}>
          {/* Section Switcher: Academic vs Technical Profiles */}
          <div
            role="tablist"
            style={{
              display: "flex",
              gap: "0.5rem",
              borderBottom: "1px solid #e5e7eb",
              paddingBottom: "0.65rem",
            }}
          >
            {[
              { id: "academic", label: "Academic Updates" },
              { id: "technical", label: "LeetCode & GitHub" },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabSwitch(tab.id)}
                  style={{
                    padding: "0.45rem 0.95rem",
                    borderRadius: "8px",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: isApplying ? "not-allowed" : "pointer",
                    background: active ? "#2563eb" : "#ffffff",
                    color: active ? "#ffffff" : "#334155",
                    border: active ? "1px solid #2563eb" : "1px solid #cbd5e1",
                    transition: "all 0.15s ease",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Section Description & Controls */}
          <p style={{ margin: 0, fontSize: "0.8rem", color: "#4b5563" }}>
            {isTechnicalTab ? (
              <>
                Upload an Excel file with <strong>Register Number</strong>, <strong>LeetCode Profile</strong>, and/or{" "}
                <strong>GitHub Profile</strong> (full URLs or usernames). Blank, <strong>-</strong>, or invalid links
                will be skipped with a warning so you can add them later.
              </>
            ) : (
              <>
                Upload an Excel file with <strong>Register Number</strong> and only the academic columns you want to
                update. Blank cells keep existing values unchanged; valid <strong>0</strong> values are saved.
              </>
            )}
          </p>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={isTechnicalTab ? downloadTechnicalProfileUpdateTemplate : downloadStudentUpdateTemplate}
              style={{ background: "transparent", border: "none", color: "#2563eb", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: 0, fontSize: "0.82rem" }}
            >
              <FaDownload />{" "}
              {isTechnicalTab ? "Download Technical Profiles Template" : "Download Semester Template"}
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleFileChange} />
            <button
              type="button"
              className="admin-submit-button"
              disabled={isParsing || isApplying}
              onClick={() => fileRef.current?.click()}
              style={{ padding: "0.45rem 0.95rem", fontSize: "0.82rem" }}
            >
              {isParsing ? "Reading..." : fileName ? "Replace Excel File" : "Choose Excel File"}
            </button>
          </div>

          {fileName && (
            <div style={{ fontSize: "0.78rem", color: "#4b5563" }}>
              File: <strong>{fileName}</strong> • Updating columns:{" "}
              <strong>{detectedColumns.join(", ")}</strong>
            </div>
          )}

          {preview && (
            <>
              <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "0.8rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: "0.4rem 0.75rem", color: "#1e293b" }}>
                  <span>Uploaded: <strong>{preview.totalUploaded}</strong></span>
                  <span>Matched: <strong>{preview.matchedCount}</strong></span>
                  <span>Will Update: <strong>{preview.changedStudentsCount}</strong></span>
                  <span>Unchanged: <strong>{preview.unchangedCount}</strong></span>
                  <span>Duplicates: <strong>{preview.duplicates?.length || 0}</strong></span>
                  <span>Conflicts: <strong>{preview.conflicts?.length || 0}</strong></span>
                  <span>Unmatched: <strong>{preview.unmatched?.length || 0}</strong></span>
                  <span>
                    {hasWarnings && !hasBlockers ? "Warnings" : "Invalid"}:{" "}
                    <strong>{hasWarnings && !hasBlockers ? preview.warnings.length : preview.invalidEntries?.length || 0}</strong>
                  </span>
                </div>
              </div>

              {hasWarnings && (
                <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e", borderRadius: "8px", padding: "0.75rem 0.9rem", fontSize: "0.78rem", lineHeight: 1.45 }}>
                  <div style={{ fontWeight: 700, marginBottom: "0.45rem" }}>
                    Skipped links ({preview.warnings.length}) — enter the correct link to add or remove from warnings:
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", maxHeight: "170px", overflowY: "auto", paddingRight: "0.2rem" }}>
                    {preview.warnings.map((w) => {
                      const key = `${w.registerNumber}::${w.field}`;
                      const isBusy = fixingKey === key;
                      return (
                        <div
                          key={key}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.3rem",
                            background: "rgba(255, 255, 255, 0.72)",
                            border: "1px solid #fde68a",
                            borderRadius: "6px",
                            padding: "0.45rem 0.6rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                            <div>
                              <strong>{w.registerNumber}</strong>
                              {w.studentName ? ` (${w.studentName})` : ""} — <strong>{w.label}</strong>
                              {w.rawValue ? <span style={{ color: "#b45309" }}> • &ldquo;{w.rawValue}&rdquo;</span> : null}
                              <span style={{ color: "#78350f" }}> ({w.warning})</span>
                            </div>
                            <button
                              type="button"
                              title="Remove from warnings (skip for now)"
                              disabled={isBusy || isApplying}
                              onClick={() => handleRemoveWarning(w)}
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "#92400e",
                                cursor: "pointer",
                                padding: "0.1rem 0.3rem",
                                fontSize: "0.85rem",
                                flexShrink: 0,
                              }}
                            >
                              <FaTimes />
                            </button>
                          </div>
                          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                            <input
                              type="text"
                              value={warningDrafts[key] ?? ""}
                              onChange={(e) =>
                                setWarningDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleApplyWarningFix(w);
                                }
                              }}
                              placeholder={`Correct ${w.label} URL or username`}
                              disabled={isBusy || isApplying}
                              style={{
                                flex: 1,
                                height: "28px",
                                padding: "0 0.55rem",
                                borderRadius: "5px",
                                border: "1px solid #f59e0b",
                                background: "#ffffff",
                                color: "#1e293b",
                                fontSize: "0.76rem",
                              }}
                            />
                            <button
                              type="button"
                              disabled={isBusy || isApplying}
                              onClick={() => handleApplyWarningFix(w)}
                              style={{
                                height: "28px",
                                padding: "0 0.65rem",
                                borderRadius: "5px",
                                border: "none",
                                background: "#d97706",
                                color: "#ffffff",
                                fontWeight: 600,
                                fontSize: "0.74rem",
                                cursor: isBusy ? "not-allowed" : "pointer",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {isBusy ? "Saving..." : "Add"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {hasBlockers && (
                <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", color: "#991b1b", borderRadius: "8px", padding: "0.7rem 0.85rem", fontSize: "0.78rem" }}>
                  {preview.invalidEntries?.length > 0 && (
                    <div>
                      <strong>Invalid values:</strong>{" "}
                      {preview.invalidEntries.slice(0, 6).map((e) => `${e.registerNumber} (${e.error})`).join("; ")}
                      {preview.invalidEntries.length > 6 ? ` (+${preview.invalidEntries.length - 6} more)` : ""}
                    </div>
                  )}
                  {preview.conflicts?.length > 0 && (
                    <div style={{ marginTop: "0.25rem" }}>
                      <strong>Conflicting duplicate rows:</strong>{" "}
                      {preview.conflicts.map((c) => c.registerNumber).join(", ")}
                    </div>
                  )}
                </div>
              )}

              {flatFieldChanges.length > 0 && (
                <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", maxHeight: "230px", overflow: "auto" }}>
                  <table className="admin-students-table" style={{ width: "100%", fontSize: "0.78rem", tableLayout: "auto" }}>
                    <thead>
                      <tr>
                        <th style={{ whiteSpace: "nowrap" }}>Reg. No.</th>
                        <th>Name</th>
                        <th style={{ whiteSpace: "nowrap" }}>Field</th>
                        <th>Existing</th>
                        <th>New</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flatFieldChanges.slice(0, 60).map((fc) => (
                        <tr key={fc.key}>
                          <td style={{ whiteSpace: "nowrap" }}>{fc.regNo}</td>
                          <td style={{ whiteSpace: "nowrap" }}>{fc.name}</td>
                          <td style={{ whiteSpace: "nowrap" }}>{fc.label}</td>
                          <td style={{ color: "#6b7280", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={fc.prev}>{fc.prev}</td>
                          <td style={{ color: "#1d4ed8", fontWeight: 600, maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={fc.next}>{fc.next}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {flatFieldChanges.length > 60 && (
                    <div style={{ padding: "0.45rem 0.75rem", fontSize: "0.75rem", color: "#6b7280", background: "#f9fafb", textAlign: "center" }}>
                      Showing first 60 of {flatFieldChanges.length} field changes
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className="admin-form-actions" style={{ marginTop: "0.25rem" }}>
            <button
              type="button"
              className="admin-submit-button"
              disabled={isApplying || !preview || hasBlockers || (preview.changedStudentsCount || 0) === 0}
              onClick={handleConfirm}
            >
              {isApplying
                ? "Updating..."
                : `Confirm Update${preview ? ` (${preview.changedStudentsCount || 0})` : ""}`}
            </button>
            <button type="button" className="admin-cancel-button" onClick={handleClose} disabled={isApplying}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentBulkUpdateModal;
