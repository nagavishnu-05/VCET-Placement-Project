import React, { useEffect, useState, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  FaArrowLeft,
  FaCode,
  FaFilter,
  FaCheck,
  FaSearch,
  FaSignOutAlt,
  FaFileExcel,
  FaTimes,
  FaEye,
  FaSort,
  FaSyncAlt,
} from "react-icons/fa";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import CollegeHeader from "../Companies/components/CollegeHeader";
import TechnicalAnalyticsView from "../../components/TechnicalAnalyticsView";
import Loader from "../../components/Loader";
import { API_BASE_URL, getAdminAuthHeaders, clearAdminSession } from "../../config/api";
import { sanitizeExportRow } from "../../utils/excelExportSafety";
import "../../styles/ManageStudents.css";

const LINK_FILTERS = [
  { value: "ALL", label: "All Students" },
  { value: "BOTH", label: "Both Linked" },
  { value: "LC", label: "LeetCode Linked" },
  { value: "GH", label: "GitHub Linked" },
  { value: "NONE", label: "No Profiles Linked" },
];

const SORT_OPTIONS = [
  { value: "regNo", label: "Register Number" },
  { value: "lcSolved", label: "LeetCode Solved (High→Low)" },
  { value: "lcRating", label: "Contest Rating (High→Low)" },
  { value: "ghContrib", label: "GitHub Contributions (High→Low)" },
  { value: "recentActivity", label: "Most Recent Activity" },
];

const AdminTechnicalProfiles = () => {
  const year = localStorage.getItem("selectedYear") || "";
  const [summary, setSummary] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [linkFilter, setLinkFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("regNo");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const filterRef = useRef(null);

  useEffect(() => {
    if (!filterOpen) return;
    const onOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [filterOpen]);

  const fetchOverview = async () => {
    if (!year) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/student/technical-profiles-overview?year=${year}`,
        { headers: getAdminAuthHeaders() }
      );
      setSummary(res.data?.summary || null);
      setStudents(res.data?.students || []);
    } catch (err) {
      console.error("Technical profiles overview error:", err);
      toast.error(err.response?.data?.error || "Failed to load technical profiles overview.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAll = async () => {
    if (!year || refreshing) return;
    setRefreshing(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/student/technical-profiles-refresh?year=${year}`,
        {},
        { headers: getAdminAuthHeaders() }
      );
      setSummary(res.data?.summary || null);
      setStudents(res.data?.students || []);
      const stats = res.data?.refreshStats;
      if (stats) {
        const parts = [];
        if (stats.refreshedCount > 0) parts.push(`${stats.refreshedCount} updated`);
        if (stats.cachedCount > 0) parts.push(`${stats.cachedCount} already up to date`);
        if (stats.failedCount > 0) parts.push(`${stats.failedCount} unavailable`);
        toast.success(parts.length ? `Refresh complete: ${parts.join(", ")}.` : "No linked profiles to refresh.");
      } else {
        toast.success("Technical profiles refreshed.");
      }
    } catch (err) {
      console.error("Refresh technical profiles error:", err);
      toast.error(err.response?.data?.error || "Failed to refresh technical profiles.");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = students.filter((s) => {
      const hasLc = Boolean(s.leetcodeUrl);
      const hasGh = Boolean(s.githubUrl);
      if (linkFilter === "BOTH" && !(hasLc && hasGh)) return false;
      if (linkFilter === "LC" && !hasLc) return false;
      if (linkFilter === "GH" && !hasGh) return false;
      if (linkFilter === "NONE" && (hasLc || hasGh)) return false;

      if (!q) return true;
      return (
        String(s.studentName || "").toLowerCase().includes(q) ||
        String(s.studentRegisterNumber ?? "").toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === "lcSolved") {
        return (b.leetcode?.totalSolved ?? -1) - (a.leetcode?.totalSolved ?? -1);
      }
      if (sortBy === "lcRating") {
        return (b.leetcode?.contestRating ?? -1) - (a.leetcode?.contestRating ?? -1);
      }
      if (sortBy === "ghContrib") {
        return (b.github?.contributions ?? -1) - (a.github?.contributions ?? -1);
      }
      if (sortBy === "recentActivity") {
        const aDate = [a.leetcode?.lastActivityDate, a.github?.lastActivityDate].filter(Boolean).sort().pop() || "";
        const bDate = [b.leetcode?.lastActivityDate, b.github?.lastActivityDate].filter(Boolean).sort().pop() || "";
        return bDate.localeCompare(aDate);
      }
      return String(a.studentRegisterNumber ?? "").localeCompare(String(b.studentRegisterNumber ?? ""), undefined, {
        numeric: true,
      });
    });

    return sorted;
  }, [students, searchQuery, linkFilter, sortBy]);

  const handleExport = () => {
    if (visibleStudents.length === 0) {
      toast.warn("No students to export.");
      return;
    }
    const rows = visibleStudents.map((stu) =>
      sanitizeExportRow({
        "Register Number": stu.studentRegisterNumber,
        "Student Name": stu.studentName,
        "LeetCode Username": stu.leetcode?.username || "",
        "LeetCode Profile URL": stu.leetcodeUrl || "",
        "Total Problems Solved": stu.leetcode?.totalSolved ?? "",
        Easy: stu.leetcode?.easySolved ?? "",
        Medium: stu.leetcode?.mediumSolved ?? "",
        Hard: stu.leetcode?.hardSolved ?? "",
        "Contest Rating": stu.leetcode?.contestRating ?? "",
        "Contests Attended": stu.leetcode?.contestsAttended ?? "",
        "Last Accepted Submission": stu.leetcode?.lastAcceptedIST || "",
        "GitHub Username": stu.github?.username || "",
        "GitHub Profile URL": stu.githubUrl || "",
        "Public Repositories": stu.github?.publicRepos ?? "",
        Contributions: stu.github?.contributions ?? "",
        "Last Public Push": stu.github?.lastPublicPushIST || "",
        "Last Synced Date": stu.leetcode?.lastFetchedIST || stu.github?.lastFetchedIST || "",
      })
    );
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Technical Profiles");
    XLSX.writeFile(wb, `${String(Number(year) - 4).slice(-2)}-${String(year).slice(-2)}-Technical-Profiles.xlsx`);
    toast.success(`Exported ${rows.length} student record${rows.length === 1 ? "" : "s"}!`);
  };

  const handleLogout = () => {
    clearAdminSession();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-gradient-animation p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-1"></div>
        <div className="absolute top-40 -left-20 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-2"></div>
        <div className="absolute -bottom-40 left-40 w-80 h-80 bg-teal-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-3"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <CollegeHeader />
        <ToastContainer />

        <div className="admin-navbar">
          <div className="batch-info">
            <FaCode className="admin-nav-icon" />
            <span className="batch-label">
              {year ? `Technical Profiles (${Number(year) - 4}-${year})` : "Technical Profiles"}
            </span>
          </div>
          <Link to="/admin/students" className="admin-nav-button manage-companies">
            <FaArrowLeft className="admin-nav-icon" />
            Manage Students
          </Link>
          <button className="admin-nav-button logout" onClick={handleLogout}>
            <FaSignOutAlt className="admin-nav-icon" />
            Logout
          </button>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "0.75rem",
              marginBottom: "1rem",
            }}
          >
            {[
              { label: "Total Students", value: summary.totalStudents },
              { label: "LeetCode Linked", value: summary.leetcodeLinked },
              { label: "GitHub Linked", value: summary.githubLinked },
              { label: "Both Linked", value: summary.bothLinked },
              { label: "No Profiles", value: summary.noneLinked },
              ...(summary.avgLeetCodeSolved !== null
                ? [{ label: `Avg LC Solved (${summary.lcSolvedSampleCount})`, value: summary.avgLeetCodeSolved }]
                : []),
              ...(summary.avgContestRating !== null
                ? [{ label: `Avg Rating (${summary.lcRatingSampleCount})`, value: summary.avgContestRating }]
                : []),
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  background: "rgba(255, 255, 255, 0.92)",
                  borderRadius: "12px",
                  padding: "0.8rem 0.9rem",
                  textAlign: "center",
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                }}
              >
                <div style={{ fontSize: "0.76rem", color: "#64748b", fontWeight: 600 }}>{card.label}</div>
                <div style={{ fontSize: "1.35rem", color: "#0f172a", fontWeight: 700, marginTop: "0.15rem" }}>
                  {card.value}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="admin-dashboard-content">
          <div className="manage-students-header">
            <h2 className="manage-students-title">Students ({visibleStudents.length})</h2>
            <div className="student-header-right" style={{ alignItems: "center" }}>
              <div
                ref={filterRef}
                className="student-search-container"
                style={{ position: "relative", display: "flex", alignItems: "center" }}
              >
                <FaSearch className="student-search-icon" />
                <input
                  type="text"
                  placeholder="Search by Name or Reg. No..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingRight: "2.2rem" }}
                />
                <button
                  type="button"
                  onClick={() => setFilterOpen((o) => !o)}
                  title="Filter & sort technical profiles"
                  aria-label="Filter and sort technical profiles"
                  style={{
                    position: "absolute",
                    right: "0.6rem",
                    background: "transparent",
                    border: "none",
                    padding: "0.2rem",
                    cursor: "pointer",
                    color: linkFilter !== "ALL" || sortBy !== "regNo" ? "#2563eb" : "#6b7280",
                  }}
                >
                  <FaFilter />
                </button>
                {filterOpen && (
                  <div
                    role="menu"
                    style={{
                      position: "absolute",
                      top: "calc(100% + 6px)",
                      right: 0,
                      minWidth: "220px",
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "10px",
                      boxShadow: "0 12px 28px rgba(0, 0, 0, 0.14)",
                      zIndex: 60,
                      padding: "0.35rem 0",
                    }}
                  >
                    <div style={{ padding: "0.25rem 0.8rem", fontSize: "0.7rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                      Filter
                    </div>
                    {LINK_FILTERS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setLinkFilter(opt.value);
                          setFilterOpen(false);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0.45rem 0.85rem",
                          background: linkFilter === opt.value ? "#eff6ff" : "transparent",
                          color: linkFilter === opt.value ? "#1d4ed8" : "#374151",
                          border: "none",
                          fontSize: "0.82rem",
                          fontWeight: linkFilter === opt.value ? 600 : 500,
                          cursor: "pointer",
                        }}
                      >
                        <span>{opt.label}</span>
                        {linkFilter === opt.value && <FaCheck style={{ fontSize: "0.7rem" }} />}
                      </button>
                    ))}
                    <div style={{ borderTop: "1px solid #e5e7eb", margin: "0.35rem 0" }} />
                    <div style={{ padding: "0.25rem 0.8rem", fontSize: "0.7rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <FaSort /> Sort By
                    </div>
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSortBy(opt.value);
                          setFilterOpen(false);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0.45rem 0.85rem",
                          background: sortBy === opt.value ? "#eff6ff" : "transparent",
                          color: sortBy === opt.value ? "#1d4ed8" : "#374151",
                          border: "none",
                          fontSize: "0.82rem",
                          fontWeight: sortBy === opt.value ? 600 : 500,
                          cursor: "pointer",
                        }}
                      >
                        <span>{opt.label}</span>
                        {sortBy === opt.value && <FaCheck style={{ fontSize: "0.7rem" }} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleRefreshAll}
                disabled={refreshing || loading}
                title="Refresh linked technical profiles (respects cache cooldowns)"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 18px",
                  fontSize: "15px",
                  fontWeight: 600,
                  background: "rgba(255, 255, 255, 0.95)",
                  color: "#1e293b",
                  border: "none",
                  borderRadius: "6px",
                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                  marginRight: "16px",
                  cursor: refreshing || loading ? "not-allowed" : "pointer",
                  opacity: refreshing ? 0.75 : 1,
                  whiteSpace: "nowrap",
                  transition: "background-color 0.2s ease, opacity 0.2s ease",
                }}
              >
                <FaSyncAlt className={refreshing ? "animate-spin" : ""} style={{ fontSize: "14px", color: "#2563eb" }} />
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>

              <button className="student-export-btn" onClick={handleExport} style={{ marginRight: 0 }}>
                <FaFileExcel /> Export Excel
              </button>
            </div>
          </div>

          <div className="student-table-container">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Reg. No.</th>
                  <th>Name</th>
                  <th>LC Solved</th>
                  <th>LC Rating</th>
                  <th>GH Repos</th>
                  <th>GH Contrib</th>
                  <th>Last LC Activity</th>
                  <th>Last GH Activity</th>
                  <th>View</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "1.5rem", color: "#6b7280" }}>
                      No students match the current search or filter.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((stu) => (
                    <tr key={stu._id}>
                      <td>{stu.studentRegisterNumber}</td>
                      <td>{stu.studentName}</td>
                      <td>{stu.leetcodeUrl ? stu.leetcode?.totalSolved ?? "—" : "Not linked"}</td>
                      <td>{stu.leetcodeUrl ? stu.leetcode?.contestRating ?? "—" : "—"}</td>
                      <td>{stu.githubUrl ? stu.github?.publicRepos ?? "—" : "Not linked"}</td>
                      <td>{stu.githubUrl ? stu.github?.contributions ?? "—" : "—"}</td>
                      <td style={{ fontSize: "0.78rem" }}>{stu.leetcode?.lastAcceptedIST || stu.leetcode?.lastActivityDate || "—"}</td>
                      <td style={{ fontSize: "0.78rem" }}>{stu.github?.lastPublicPushIST || stu.github?.lastActivityDate || "—"}</td>
                      <td>
                        <button
                          type="button"
                          className="student-view-rounds-btn"
                          style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                          onClick={() => setSelectedStudent(stu)}
                        >
                          <FaEye /> Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Individual Technical Profile Modal */}
        {selectedStudent && (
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
            onClick={() => {
              setSelectedStudent(null);
              fetchOverview();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "900px",
                maxHeight: "90vh",
                overflowY: "auto",
                background: "#f8f9fc",
                border: "1px solid #e1e5ec",
                borderRadius: "18px",
                padding: "1.4rem 1.6rem",
                boxShadow: "0 24px 60px rgba(15, 23, 42, 0.24)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid #e1e5ec" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: "#182334" }}>{selectedStudent.studentName}</h3>
                  <div style={{ fontSize: "0.84rem", color: "#64748b", marginTop: "0.15rem" }}>Reg. No: {selectedStudent.studentRegisterNumber}</div>
                </div>
                <button
                  type="button"
                  aria-label="Close technical details"
                  onClick={() => {
                    setSelectedStudent(null);
                    fetchOverview();
                  }}
                  style={{ background: "transparent", border: "none", color: "#64748b", fontSize: "1.1rem", cursor: "pointer", padding: "0.2rem" }}
                >
                  <FaTimes />
                </button>
              </div>

              <TechnicalAnalyticsView
                apiBase={`${API_BASE_URL}/api/student/${selectedStudent._id}`}
                getHeaders={getAdminAuthHeaders}
                year={year}
                compactModal
                initialLinks={{
                  leetcode: selectedStudent.leetcodeUrl || "",
                  github: selectedStudent.githubUrl || "",
                }}
                studentContextKey={`${year}-${selectedStudent._id}`}
                onLinksSaved={(updated) => {
                  setSelectedStudent((prev) =>
                    prev ? { ...prev, leetcodeUrl: updated.leetcode, githubUrl: updated.github } : prev
                  );
                }}
                allowEdit
              />
            </div>
          </div>
        )}
      </div>

      {loading && <Loader message="Loading technical profiles..." />}
    </div>
  );
};

export default AdminTechnicalProfiles;
