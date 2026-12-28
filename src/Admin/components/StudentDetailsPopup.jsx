import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaTimes, FaUserGraduate, FaListAlt, FaPencilAlt } from "react-icons/fa";
import { API_BASE_URL, getAdminAuthHeaders } from "../../config/api";
import CustomDropdown from "../../components/CustomDropdown";
import TechnicalProfilesSection from "../../components/TechnicalProfilesSection";

const statusBadgeStyle = (status) => {
  const map = {
    Selected: { background: "#dcfce7", color: "#166534", border: "1px solid #86efac" },
    "In Recruitment": { background: "#fef9c3", color: "#854d0e", border: "1px solid #fde047" },
    "Not Placed": { background: "#f3f4f6", color: "#374151", border: "1px solid #d1d5db" },
  };
  return {
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: "9999px",
    fontSize: "0.75rem",
    fontWeight: 600,
    ...(map[status] || map["Not Placed"]),
  };
};

const toEditForm = (s) => ({
  studentName: s?.studentName ?? "",
  studentEmailID: s?.studentEmailID ?? "",
  studentMobileNumber: s?.studentMobileNumber ?? "",
  studentTenthPercentage: s?.studentTenthPercentage ?? "",
  studentTwelthPercentage: s?.studentTwelthPercentage ?? "",
  studentDiploma: s?.studentDiploma ?? "",
  studentUGCGPA: s?.studentUGCGPA ?? "",
  studentCurrentArrears: s?.studentCurrentArrears ?? 0,
  studentHistoryOfArrears: s?.studentHistoryOfArrears ?? 0,
  studentPlacementInterest:
    String(s?.studentPlacementInterest || "").trim().toLowerCase() === "no" ? "No" : "Yes",
});

const StudentDetailsPopup = ({
  isOpen,
  onClose,
  studentId,
  initialStudent = null,
  year,
  onViewCompanyRounds,
  onStudentUpdated,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(toEditForm(null));
  const [isSaving, setIsSaving] = useState(false);
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const requestId = ++activeRequestRef.current;

    if (!isOpen || !studentId || !year) {
      setData(null);
      setError("");
      setLoading(false);
      setIsEditing(false);
      return;
    }

    setData(null);
    setError("");
    setLoading(true);
    setIsEditing(false);

    const controller = new AbortController();

    const fetchDetails = async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/shortlist/student-history/${studentId}?year=${year}`,
          {
            headers: getAdminAuthHeaders(),
            signal: controller.signal,
          }
        );

        if (requestId !== activeRequestRef.current) return;

        const fetchedId = res.data?.student?._id ? String(res.data.student._id) : null;
        if (fetchedId && fetchedId !== String(studentId)) {
          setError("Mismatched student record received. Please retry.");
          setData(null);
          return;
        }

        setData(res.data);
      } catch (err) {
        if (axios.isCancel(err) || err.name === "CanceledError" || err.name === "AbortError") {
          return;
        }
        if (requestId !== activeRequestRef.current) return;

        const msg =
          err.response?.status === 401 || err.response?.status === 403
            ? "Please log in again as Admin to view student details."
            : err.response?.data?.error || "Failed to load student details.";
        setError(msg);
        setData(null);
      } finally {
        if (requestId === activeRequestRef.current) {
          setLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      controller.abort();
    };
  }, [isOpen, studentId, year]);

  if (!isOpen || !studentId) return null;

  const isDataForCurrentStudent =
    Boolean(data?.student?._id) && String(data.student._id) === String(studentId);
  const fetchedStudent = isDataForCurrentStudent ? data.student : null;
  const overview = isDataForCurrentStudent ? data.overview : null;

  const rowStudent =
    initialStudent && String(initialStudent._id) === String(studentId) ? initialStudent : null;
  const displayName = fetchedStudent?.studentName || rowStudent?.studentName || "Student Details";
  const displayRegNo =
    fetchedStudent?.studentRegisterNumber ?? rowStudent?.studentRegisterNumber ?? null;
  const displayBranch = fetchedStudent?.studentBranch || rowStudent?.studentBranch || null;
  const displayGradYear =
    fetchedStudent?.studentGraduationYear || rowStudent?.studentGraduationYear || year || null;

  const startEditing = () => {
    if (!fetchedStudent) return;
    setEditForm(toEditForm(fetchedStudent));
    setIsEditing(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (isSaving || !fetchedStudent) return;
    setIsSaving(true);
    try {
      const payload = {
        studentName: editForm.studentName,
        studentEmailID: editForm.studentEmailID,
        studentMobileNumber: editForm.studentMobileNumber,
        studentTenthPercentage: editForm.studentTenthPercentage,
        studentTwelthPercentage: editForm.studentTwelthPercentage,
        studentDiploma: editForm.studentDiploma,
        studentUGCGPA: editForm.studentUGCGPA,
        studentCurrentArrears: editForm.studentCurrentArrears,
        studentHistoryOfArrears: editForm.studentHistoryOfArrears,
        studentPlacementInterest: editForm.studentPlacementInterest,
      };

      const res = await axios.put(
        `${API_BASE_URL}/api/student/${studentId}?year=${year}`,
        payload,
        { headers: getAdminAuthHeaders() }
      );

      const updatedStudent = res.data;
      setData((prev) => (prev ? { ...prev, student: updatedStudent } : prev));
      setIsEditing(false);
      toast.success("Student details updated successfully");
      onStudentUpdated?.(updatedStudent);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update student details");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-modal-overlay" style={{ zIndex: 1200 }} onClick={onClose}>
      <div
        className="admin-modal-content"
        style={{ maxWidth: "760px", width: "95%", maxHeight: "88vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <FaUserGraduate />
              {displayName}
            </h2>
            {(displayRegNo !== null || displayBranch || displayGradYear) && (
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.875rem", color: "#4b5563" }}>
                {displayRegNo !== null && (
                  <>
                    Reg. No: <strong>{displayRegNo}</strong>
                  </>
                )}
                {displayBranch ? ` • ${displayBranch}` : ""}
                {displayGradYear ? ` • Batch ${Number(displayGradYear) - 4}-${displayGradYear}` : ""}
              </p>
            )}
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem" }}>
            {fetchedStudent && !isEditing && (
              <button
                type="button"
                onClick={startEditing}
                title="Edit Student Details"
                aria-label="Edit Student Details"
                style={{
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  boxShadow: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#374151",
                  fontSize: "0.95rem",
                  lineHeight: 1,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "#2563eb"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "#374151"; }}
              >
                <FaPencilAlt />
              </button>
            )}
            <button className="admin-modal-close" onClick={onClose} aria-label="Close student details">
              <FaTimes />
            </button>
          </div>
        </div>

        <div style={{ padding: "1.25rem", overflowY: "auto", flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "#4b5563" }}>
              Loading student details...
            </div>
          ) : error ? (
            <div
              style={{
                padding: "1rem",
                borderRadius: "8px",
                background: "#fee2e2",
                color: "#991b1b",
                border: "1px solid #fca5a5",
              }}
            >
              {error}
            </div>
          ) : !fetchedStudent ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "#6b7280" }}>
              No student data available.
            </div>
          ) : isEditing ? (
            <form onSubmit={handleSaveStudent} style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              <div style={{ fontSize: "0.78rem", color: "#6b7280" }}>
                Register Number (<strong>{fetchedStudent.studentRegisterNumber}</strong>), batch, and placement history are protected and cannot be changed here.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.75rem" }}>
                <div>
                  <label style={labelStyle}>Student Name *</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    required
                    value={editForm.studentName}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentName: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Email Address</label>
                  <input
                    type="email"
                    className="admin-form-input"
                    value={editForm.studentEmailID}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentEmailID: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Mobile Number</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={editForm.studentMobileNumber}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentMobileNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>UG CGPA (0–10)</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.01"
                    className="admin-form-input"
                    value={editForm.studentUGCGPA}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentUGCGPA: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>10th % (0–100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    className="admin-form-input"
                    value={editForm.studentTenthPercentage}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentTenthPercentage: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>12th %</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={editForm.studentTwelthPercentage}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentTwelthPercentage: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Diploma %</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={editForm.studentDiploma}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentDiploma: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Current Arrears</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="admin-form-input"
                    value={editForm.studentCurrentArrears}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentCurrentArrears: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>History of Arrears</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="admin-form-input"
                    value={editForm.studentHistoryOfArrears}
                    onChange={(e) => setEditForm((p) => ({ ...p, studentHistoryOfArrears: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Placement Interest</label>
                  <CustomDropdown
                    fullWidth
                    height="40px"
                    value={editForm.studentPlacementInterest}
                    onChange={(val) => setEditForm((p) => ({ ...p, studentPlacementInterest: val }))}
                    options={[
                      { value: "Yes", label: "Yes" },
                      { value: "No", label: "No" },
                    ]}
                  />
                </div>
              </div>
              <div className="admin-form-actions" style={{ marginTop: "0.5rem" }}>
                <button type="submit" className="admin-submit-button" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  className="admin-cancel-button"
                  disabled={isSaving}
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Placement Summary */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "0.75rem",
                }}
              >
                <div style={{ padding: "0.85rem", borderRadius: "10px", background: "#eff6ff", border: "1px solid #bfdbfe" }}>
                  <div style={{ fontSize: "0.75rem", color: "#1e40af", fontWeight: 600 }}>Placement Status</div>
                  <div style={{ marginTop: "0.3rem" }}>
                    <span style={statusBadgeStyle(overview?.placementStatus || "Not Placed")}>
                      {overview?.placementStatus || "Not Placed"}
                    </span>
                  </div>
                </div>
                <div style={{ padding: "0.85rem", borderRadius: "10px", background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                  <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 600 }}>Companies Associated</div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#14532d" }}>
                    {overview?.uniqueCompaniesCount ?? 0}
                  </div>
                </div>
                <div style={{ padding: "0.85rem", borderRadius: "10px", background: "#fefce8", border: "1px solid #fef08a" }}>
                  <div style={{ fontSize: "0.75rem", color: "#854d0e", fontWeight: 600 }}>Offers Received</div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#713f12" }}>
                    {overview?.totalOffersCount ?? 0}
                  </div>
                </div>
                <div style={{ padding: "0.85rem", borderRadius: "10px", background: "#faf5ff", border: "1px solid #e9d5ff" }}>
                  <div style={{ fontSize: "0.75rem", color: "#6b21a8", fontWeight: 600 }}>Selected Offer</div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#581c87", marginTop: "0.2rem" }}>
                    {overview?.finalSelection?.companyName || "None Selected"}
                  </div>
                </div>
              </div>

              {/* Student Academic & Contact Info */}
              <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "1rem", background: "#ffffff" }}>
                <h3 style={{ margin: "0 0 0.75rem", fontSize: "0.95rem", color: "#111827" }}>
                  Academic & Contact Information
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "0.75rem",
                    fontSize: "0.875rem",
                    color: "#374151",
                  }}
                >
                  <div><strong>Register Number:</strong> {fetchedStudent.studentRegisterNumber}</div>
                  <div><strong>Degree:</strong> {fetchedStudent.studentDegree || "—"}</div>
                  <div><strong>Department / Branch:</strong> {fetchedStudent.studentBranch || "—"}</div>
                  <div><strong>Graduation Year:</strong> {fetchedStudent.studentGraduationYear || "—"}</div>
                  <div><strong>UG CGPA:</strong> {fetchedStudent.studentUGCGPA ?? "—"}</div>
                  <div><strong>10th %:</strong> {fetchedStudent.studentTenthPercentage ?? "—"}</div>
                  <div><strong>12th %:</strong> {fetchedStudent.studentTwelthPercentage || "—"}</div>
                  <div><strong>Diploma %:</strong> {fetchedStudent.studentDiploma || "—"}</div>
                  <div><strong>Current Arrears:</strong> {fetchedStudent.studentCurrentArrears ?? 0}</div>
                  <div><strong>History of Arrears:</strong> {fetchedStudent.studentHistoryOfArrears ?? 0}</div>
                  <div><strong>Email:</strong> {fetchedStudent.studentEmailID || "—"}</div>
                  <div><strong>Mobile:</strong> {fetchedStudent.studentMobileNumber || "—"}</div>
                  <div><strong>Placement Interest:</strong> {fetchedStudent.studentPlacementInterest || "—"}</div>
                </div>
              </div>

              {/* Compact Technical Profiles (LeetCode & GitHub) */}
              <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "0.85rem", background: "#ffffff" }}>
                <h3 style={{ margin: "0 0 0.6rem", fontSize: "0.92rem", color: "#111827" }}>
                  Technical Profiles
                </h3>
                <TechnicalProfilesSection
                  compact
                  year={year}
                  apiBase={`${API_BASE_URL}/api/student/${fetchedStudent._id}`}
                  getHeaders={getAdminAuthHeaders}
                  initialLinks={fetchedStudent.technicalProfiles || {}}
                  onLinksSaved={(updated) => {
                    const merged = { ...fetchedStudent, technicalProfiles: updated };
                    if (onStudentUpdated) onStudentUpdated(merged);
                  }}
                />
              </div>

              {onViewCompanyRounds && (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="admin-submit-button"
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
                    onClick={() => {
                      onClose();
                      onViewCompanyRounds(fetchedStudent);
                    }}
                  >
                    <FaListAlt /> View Company Rounds
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const labelStyle = {
  display: "block",
  fontSize: "0.76rem",
  fontWeight: 600,
  marginBottom: "0.25rem",
  color: "#374151",
};

export default StudentDetailsPopup;
