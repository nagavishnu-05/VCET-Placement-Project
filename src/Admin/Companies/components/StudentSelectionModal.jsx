import React, { useState, useRef } from "react";
import { FaTimes, FaSearch, FaFileExcel, FaDownload } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";
import { API_BASE_URL, getAdminAuthHeaders } from "../../../config/api";
import {
  downloadShortlistTemplate,
  parseRegisterNumbersFromFile,
} from "../../../utils/excelTemplates";

const StudentSelectionModal = ({
  showStudentSelect,
  setShowStudentSelect,
  selectedStudents,
  setSelectedStudents,
  eligibleStudents,
  studentSearch,
  setStudentSearch,
  formData,
  year,
  setReloadTrigger,
  setShowForm
}) => {
  const fileInputRef = useRef(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importing, setImporting] = useState(false);

  if (!showStudentSelect) return null;

  const currentSelected = Array.isArray(selectedStudents) ? selectedStudents : [];

  const filteredEligibleStudents = eligibleStudents
    .filter(student =>
      student.studentName && student.studentName.toLowerCase().includes(studentSearch.toLowerCase())
    )
    .sort((a, b) => {
      const regA = String(a.studentRegisterNumber || '');
      const regB = String(b.studentRegisterNumber || '');
      return regA.localeCompare(regB);
    });

  const handleShortlistFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const registerNumbers = await parseRegisterNumbersFromFile(file);
      if (registerNumbers.length === 0) {
        toast.warn("No register numbers found in the uploaded file.");
        return;
      }
      const res = await axios.post(
        `${API_BASE_URL}/api/shortlist/import-preview`,
        { year, registerNumbers },
        { headers: getAdminAuthHeaders() }
      );
      setImportPreview(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || "Failed to read shortlist file");
    } finally {
      setImporting(false);
    }
  };

  const applyImportPreview = () => {
    if (!importPreview) return;
    const matchedIds = (importPreview.matched || []).map((m) => m._id);
    if (matchedIds.length === 0) {
      toast.warn("No valid matching students to add.");
      setImportPreview(null);
      return;
    }
    const merged = Array.from(new Set([...currentSelected, ...matchedIds]));
    const addedCount = merged.length - currentSelected.length;
    setSelectedStudents(merged);
    toast.success(`Added ${addedCount} matched student(s) to the selection checklist.`);
    setImportPreview(null);
  };

  const handleAddCompany = async () => {
    try {
      const companyRes = await axios.post(
        `${API_BASE_URL}/api/company/addcompany?year=${year}`,
        formData,
        { headers: getAdminAuthHeaders() }
      );

      setReloadTrigger(prev => !prev);
      setShowStudentSelect(false);
      setShowForm(false);

      const companyId = companyRes.data._id;
      try {
        await axios.post(
          `${API_BASE_URL}/api/shortlist/addshortlist`,
          {
            year: year,
            companyId: companyId,
            studentIds: currentSelected
          },
          { headers: getAdminAuthHeaders() }
        );

        const totalRounds = formData.rounds;
        const updates = currentSelected.map(studentId => {
          const roundBooleanMap = {};
          for (let i = 1; i <= totalRounds; i++) {
            roundBooleanMap[`round${i}`] = false;
          }
          return {
            studentId: studentId,
            companyId: companyId,
            rounds: roundBooleanMap,
            finalResult: false,
            studentRole: null,
          };
        });

        await axios.put(
          `${API_BASE_URL}/api/shortlist/update-rounds`,
          { year, updates },
          { headers: getAdminAuthHeaders() }
        );

        setSelectedStudents(null);
      } catch (error) {
        console.error("Shortlist Error: ", error);
      }
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const allFilteredSelected =
    filteredEligibleStudents.length > 0 &&
    filteredEligibleStudents.every((s) => currentSelected.includes(s._id));

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <h2>Students</h2>
          <button className="admin-modal-close" onClick={() => setShowStudentSelect(false)}>
            <FaTimes />
          </button>
        </div>

        <div className="admin-form-actions" style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              type="checkbox"
              id="selectAll"
              style={{ accentColor: 'blue' }}
              checked={allFilteredSelected}
              onChange={(e) => {
                if (e.target.checked) {
                  const ids = filteredEligibleStudents.map((s) => s._id);
                  setSelectedStudents(Array.from(new Set([...currentSelected, ...ids])));
                } else {
                  const filteredSet = new Set(filteredEligibleStudents.map((s) => s._id));
                  setSelectedStudents(currentSelected.filter((id) => !filteredSet.has(id)));
                }
              }}
            />
            <label htmlFor="selectAll" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
              Select All {studentSearch.trim() ? "Filtered" : ""} ({currentSelected.length})
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: "none" }}
              onChange={handleShortlistFileChange}
            />
            <button
              type="button"
              className="admin-cancel-button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
            >
              <FaFileExcel style={{ color: "#15803d" }} /> {importing ? "Parsing..." : "Upload Shortlist"}
            </button>
            <button
              type="button"
              onClick={downloadShortlistTemplate}
              title="Download Shortlist Excel Template"
              style={{ background: "transparent", border: "none", color: "#2563eb", cursor: "pointer", fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "0.3rem", fontWeight: 600 }}
            >
              <FaDownload /> Template
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="admin-search-container">
              <FaSearch className="admin-search-icon" />
              <input
                type="text"
                placeholder="Search students by name..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                style={{
                  padding: '0.5rem 2rem 0.5rem 2rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  width: '190px'
                }}
              />
            </div>
            <button className="admin-submit-button" onClick={handleAddCompany}>
              Add Company
            </button>
            <button
              className="admin-cancel-button"
              onClick={() => {
                setShowStudentSelect(false);
                setShowForm(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Excel Import Preview Panel */}
        {importPreview && (
          <div style={{ margin: "0.75rem 1rem", padding: "0.85rem 1rem", borderRadius: "8px", background: "#eff6ff", border: "1px solid #bfdbfe", fontSize: "0.82rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <strong style={{ color: "#1e3a8a" }}>Shortlist Upload Preview</strong>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="admin-submit-button"
                  onClick={applyImportPreview}
                  style={{ padding: "0.3rem 0.7rem", fontSize: "0.78rem" }}
                >
                  Confirm & Select Matched ({importPreview.matched?.length || 0})
                </button>
                <button
                  type="button"
                  className="admin-cancel-button"
                  onClick={() => setImportPreview(null)}
                  style={{ padding: "0.3rem 0.7rem", fontSize: "0.78rem" }}
                >
                  Cancel
                </button>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginTop: "0.5rem", color: "#1e293b" }}>
              <span>Uploaded: <strong>{importPreview.totalUploaded}</strong></span>
              <span>Matched: <strong>{importPreview.matched?.length || 0}</strong></span>
              <span>Duplicates: <strong>{importPreview.duplicates?.length || 0}</strong></span>
              <span>Unmatched: <strong>{importPreview.unmatched?.length || 0}</strong></span>
            </div>
            {importPreview.unmatched?.length > 0 && (
              <div style={{ marginTop: "0.4rem", color: "#991b1b" }}>
                Unmatched: {importPreview.unmatched.slice(0, 10).map((u) => u.registerNumber || "(blank)").join(", ")}
                {importPreview.unmatched.length > 10 ? ` (+${importPreview.unmatched.length - 10} more)` : ""}
              </div>
            )}
          </div>
        )}

        <div className="admin-students-table-container">
          <table className="admin-students-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'center' }}>Select</th>
                <th style={{ textAlign: 'center', width: '120px' }}>Register No.</th>
                <th style={{ textAlign: 'center', width: '200px' }}>Name</th>
                <th style={{ textAlign: 'center' }}>10th %</th>
                <th style={{ textAlign: 'center' }}>12th %</th>
                <th style={{ textAlign: 'center' }}>Diploma %</th>
                <th style={{ textAlign: 'center' }}>CGPA</th>
              </tr>
            </thead>
            <tbody>
              {filteredEligibleStudents.map((student) => (
                <tr key={student._id}>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      style={{ accentColor: 'blue' }}
                      checked={currentSelected.includes(student._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStudents([...currentSelected, student._id]);
                        } else {
                          setSelectedStudents(
                            currentSelected.filter((id) => id !== student._id)
                          );
                        }
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>{student.studentRegisterNumber}</td>
                  <td style={{ textAlign: 'left' }}>{student.studentName}</td>
                  <td style={{ textAlign: 'center' }}>{student.studentTenthPercentage}</td>
                  <td style={{ textAlign: 'center' }}>{student.studentTwelthPercentage}</td>
                  <td style={{ textAlign: 'center' }}>{student.studentDiploma}</td>
                  <td style={{ textAlign: 'center' }}>{student.studentUGCGPA}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentSelectionModal;
