import React, { useState, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaTimes, FaDownload } from "react-icons/fa";
import { API_BASE_URL, getAdminAuthHeaders } from "../../../config/api";
import {
  downloadStudentUpdateTemplate,
  parseStudentUpdatesFromFile,
} from "../../../utils/excelTemplates";

const StudentBulkUpdateModal = ({ isOpen, onClose, year, onSuccess }) => {
  const fileRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [detectedColumns, setDetectedColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  if (!isOpen) return null;

  const resetAll = () => {
    setFileName("");
    setDetectedColumns([]);
    setRows([]);
    setPreview(null);
    setIsParsing(false);
    setIsApplying(false);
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
      toast.success(
        `Updated ${res.data?.updatedCount ?? 0} student(s) (${res.data?.unchangedCount ?? 0} unchanged).`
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

  const hasBlockers =
    (preview?.invalidEntries?.length || 0) > 0 || (preview?.conflicts?.length || 0) > 0;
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
        style={{ maxWidth: "680px", width: "95%", maxHeight: "88vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal-header">
          <h2>Import Student Updates</h2>
          <button type="button" className="admin-modal-close" onClick={handleClose} disabled={isApplying}>
            <FaTimes />
          </button>
        </div>

        <div style={{ padding: "1.1rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.85rem" }}>
          <p style={{ margin: 0, fontSize: "0.8rem", color: "#4b5563" }}>
            Upload an Excel file with <strong>Register Number</strong> and only the columns you want to update.
            Blank cells keep existing values unchanged; valid <strong>0</strong> values are saved.
          </p>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={downloadStudentUpdateTemplate}
              style={{ background: "transparent", border: "none", color: "#2563eb", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: 0, fontSize: "0.82rem" }}
            >
              <FaDownload /> Download Semester Template
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleFileChange} />
            <button
              type="button"
              className="admin-submit-button"
              disabled={isParsing || isApplying}
              onClick={() => fileRef.current?.click()}
              style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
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
                  <span>Invalid: <strong>{preview.invalidEntries?.length || 0}</strong></span>
                </div>
              </div>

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
                <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", maxHeight: "220px", overflowY: "auto" }}>
                  <table className="admin-students-table" style={{ width: "100%", fontSize: "0.78rem" }}>
                    <thead>
                      <tr>
                        <th>Reg. No.</th>
                        <th>Name</th>
                        <th>Field</th>
                        <th>Existing</th>
                        <th>New</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flatFieldChanges.slice(0, 60).map((fc) => (
                        <tr key={fc.key}>
                          <td>{fc.regNo}</td>
                          <td>{fc.name}</td>
                          <td>{fc.label}</td>
                          <td style={{ color: "#6b7280" }}>{fc.prev}</td>
                          <td style={{ color: "#1d4ed8", fontWeight: 600 }}>{fc.next}</td>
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
