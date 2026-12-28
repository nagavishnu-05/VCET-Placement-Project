import React, { useState, useRef, useEffect } from "react";
import { FaFileExcel, FaSearch, FaInfoCircle, FaFilter, FaCheck, FaEllipsisV } from "react-icons/fa";

const STATUS_FILTERS = [
  { value: "ALL", label: "All Students" },
  { value: "PLACED", label: "Placed" },
  { value: "UNPLACED", label: "Unplaced" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
];

const StudentTable = ({
  studentInformationsDetail,
  searchQuery,
  setSearchQuery,
  statusFilter = "ALL",
  setStatusFilter,
  placedStudentIds = new Set(),
  handleViewRounds,
  handleViewDetails,
  handleExportStudentRounds,
  handleExportAllStudents,
  onOpenBulkUpdate,
}) => {
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const filterRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!filterOpen && !menuOpen) return;
    const handleOutside = (e) => {
      if (filterOpen && filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [filterOpen, menuOpen]);

  const isFilterActive = statusFilter !== "ALL";

  const filteredStudents = [...studentInformationsDetail]
    .filter((student) => {
      if (statusFilter !== "ALL") {
        const isInterested =
          String(student.studentPlacementInterest || "").trim().toLowerCase() === "yes";
        const isPlaced = placedStudentIds.has(String(student._id));

        if (statusFilter === "PLACED" && !isPlaced) return false;
        if (statusFilter === "UNPLACED" && !(isInterested && !isPlaced)) return false;
        if (statusFilter === "NOT_INTERESTED" && isInterested) return false;
      }

      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        String(student.studentName || "").toLowerCase().includes(query) ||
        String(student.studentRegisterNumber ?? "").toLowerCase().includes(query)
      );
    })
    .sort((a, b) => a.studentRegisterNumber - b.studentRegisterNumber);

  return (
    <>
      <div className="manage-students-header">
        <h2 className="manage-students-title">
          Students ({filteredStudents.length})
        </h2>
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
            {setStatusFilter && (
              <>
                <button
                  type="button"
                  onClick={() => setFilterOpen((o) => !o)}
                  title={
                    isFilterActive
                      ? `Filter: ${STATUS_FILTERS.find((f) => f.value === statusFilter)?.label}`
                      : "Filter by placement status"
                  }
                  aria-label="Filter students by placement status"
                  aria-expanded={filterOpen}
                  style={{
                    position: "absolute",
                    right: "0.6rem",
                    background: "transparent",
                    border: "none",
                    padding: "0.2rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: isFilterActive ? "#2563eb" : "#6b7280",
                    fontSize: "0.85rem",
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
                      minWidth: "165px",
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      boxShadow: "0 10px 25px rgba(0, 0, 0, 0.12)",
                      zIndex: 60,
                      padding: "0.25rem 0",
                    }}
                  >
                    {STATUS_FILTERS.map((opt) => {
                      const selected = statusFilter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setStatusFilter(opt.value);
                            setFilterOpen(false);
                          }}
                          style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "0.5rem 0.85rem",
                            background: selected ? "#eff6ff" : "transparent",
                            color: selected ? "#1d4ed8" : "#374151",
                            border: "none",
                            fontSize: "0.84rem",
                            fontWeight: selected ? 600 : 500,
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <span>{opt.label}</span>
                          {selected && <FaCheck style={{ fontSize: "0.72rem" }} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <button className="student-export-btn" onClick={handleExportAllStudents}>
            <FaFileExcel /> Export to Excel
          </button>

          {onOpenBulkUpdate && (
            <div ref={menuRef} style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                title="More actions"
                aria-label="More student actions"
                aria-expanded={menuOpen}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: "0.25rem",
                  boxShadow: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: menuOpen ? "#dbeafe" : "#ffffff",
                  fontSize: "1.05rem",
                  lineHeight: 1,
                }}
              >
                <FaEllipsisV />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    right: 0,
                    minWidth: "195px",
                    background: "#ffffff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.14)",
                    zIndex: 60,
                    padding: "0.3rem 0",
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBulkUpdate();
                    }}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      padding: "0.5rem 0.85rem",
                      background: "transparent",
                      color: "#1f2937",
                      border: "none",
                      fontSize: "0.84rem",
                      fontWeight: 500,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <FaFileExcel style={{ color: "#15803d", fontSize: "0.8rem" }} />
                    Import Student Updates
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="student-table-container">
        <table className="student-table">
          <thead>
            <tr>
              <th>S. No.</th>
              <th>Name</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ textAlign: "center", padding: "1.5rem", color: "#6b7280" }}>
                  No students match the current search or filter.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => (
                <tr key={student._id}>
                  <td>{student.studentRegisterNumber}</td>
                  <td>{student.studentName}</td>
                  <td>
                    <div className="action-buttons">
                      {handleViewDetails && (
                        <button
                          className="student-view-rounds-btn"
                          onClick={() => handleViewDetails(student)}
                          style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
                        >
                          <FaInfoCircle /> Details
                        </button>
                      )}
                      <button
                        className="student-view-rounds-btn"
                        onClick={() => handleViewRounds(student)}
                      >
                        View Company Rounds
                      </button>
                      <button
                        className="student-export-btn"
                        onClick={() => handleExportStudentRounds(student)}
                      >
                        <FaFileExcel /> Export Rounds
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default StudentTable;
