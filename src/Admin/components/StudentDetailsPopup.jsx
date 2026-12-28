import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { FaTimes, FaUserGraduate, FaListAlt } from "react-icons/fa";
import { API_BASE_URL, getAdminAuthHeaders } from "../../config/api";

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

const StudentDetailsPopup = ({
  isOpen,
  onClose,
  studentId,
  initialStudent = null,
  year,
  onViewCompanyRounds,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const requestId = ++activeRequestRef.current;

    if (!isOpen || !studentId || !year) {
      setData(null);
      setError("");
      setLoading(false);
      return;
    }

    // Immediately clear any previously fetched student details before requesting new data
    setData(null);
    setError("");
    setLoading(true);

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

        // Ignore stale or outdated responses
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

  // Guard: only use fetched data when it strictly matches the currently requested studentId
  const isDataForCurrentStudent =
    Boolean(data?.student?._id) && String(data.student._id) === String(studentId);
  const fetchedStudent = isDataForCurrentStudent ? data.student : null;
  const overview = isDataForCurrentStudent ? data.overview : null;

  // Immediate identity source from the clicked table row, enriched once fetchedStudent matches
  const rowStudent =
    initialStudent && String(initialStudent._id) === String(studentId) ? initialStudent : null;
  const displayName = fetchedStudent?.studentName || rowStudent?.studentName || "Student Details";
  const displayRegNo =
    fetchedStudent?.studentRegisterNumber ?? rowStudent?.studentRegisterNumber ?? null;
  const displayBranch = fetchedStudent?.studentBranch || rowStudent?.studentBranch || null;
  const displayGradYear =
    fetchedStudent?.studentGraduationYear || rowStudent?.studentGraduationYear || year || null;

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
          <button className="admin-modal-close" onClick={onClose} aria-label="Close student details">
            <FaTimes />
          </button>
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

export default StudentDetailsPopup;
