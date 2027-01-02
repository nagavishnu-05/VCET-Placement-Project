import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FaBuilding,
  FaSignOutAlt,
  FaPlus,
  FaUsers,
  FaSearch,
  FaFilter,
  FaCheck,
  FaSort
} from "react-icons/fa";

const FILTER_OPTIONS = [
  { value: "ALL", label: "All Companies" },
  { value: "On Campus", label: "On Campus" },
  { value: "Off Campus", label: "Off Campus" },
];

const SORT_OPTIONS = [
  { value: "date_asc", label: "Date: Asc to Desc" },
  { value: "date_desc", label: "Date: Desc to Asc" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "ctc_desc", label: "CTC: High to Low" },
  { value: "ctc_asc", label: "CTC: Low to High" },
];

const CompanyNavbar = ({
  year,
  navigate,
  showStudentPopup,
  companySearchQuery,
  setCompanySearchQuery,
  recruitmentFilter = "ALL",
  setRecruitmentFilter,
  sortBy = "date_asc",
  setSortBy,
  setShowForm,
  setShowRoundInsights,
  handleLogout
}) => {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  useEffect(() => {
    if (!filterOpen) return;
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [filterOpen]);

  const isFilterActive = recruitmentFilter !== "ALL" || sortBy !== "date_asc";

  return (
    <div
      className="admin-navbar company-navbar"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        gap: "0.75rem",
      }}
    >
      <div className="company-navbar-left">
        <div className="batch-info" onClick={() => navigate("/AdminDashboard")} style={{ cursor: "pointer", flexShrink: 0 }}>
          <FaBuilding className="admin-nav-icon" />
          <span className="batch-label">
            {year ? `Batch ${year - 4}-${year}` : "Loading Batch..."}
          </span>
        </div>
        {!showStudentPopup && (
          <>
            <div
              ref={filterRef}
              className="admin-search-container company-search-container"
              style={{ position: "relative", display: "flex", alignItems: "center", flexShrink: 0 }}
            >
              <FaSearch className="admin-search-icon" />
              <input
                type="text"
                className="company-search-input"
                placeholder="Search companies"
                value={companySearchQuery}
                onChange={(e) => setCompanySearchQuery(e.target.value)}
                style={{
                  padding: "0.8rem 2.3rem 0.8rem 2rem",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "0.875rem",
                  fontWeight: "600",
                  transition: "all 0.3s ease"
                }}
              />
              {setRecruitmentFilter && (
                <>
                  <button
                    type="button"
                    onClick={() => setFilterOpen((prev) => !prev)}
                    title={isFilterActive ? `Filter: ${recruitmentFilter}` : "Filter by recruitment type"}
                    aria-label="Filter companies by recruitment type"
                    aria-expanded={filterOpen}
                    style={{
                      position: "absolute",
                      right: "0.6rem",
                      background: "transparent",
                      border: "none",
                      padding: "0.25rem",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: isFilterActive ? "#2563eb" : "#6b7280",
                      fontSize: "0.85rem",
                      transition: "color 0.2s ease",
                    }}
                  >
                    <FaFilter />
                  </button>
                  {filterOpen && (
                    <div
                      role="menu"
                      className="company-filter-menu"
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        right: 0,
                        minWidth: "205px",
                        maxWidth: "calc(100vw - 2rem)",
                        background: "#ffffff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "10px",
                        boxShadow: "0 12px 28px rgba(0, 0, 0, 0.14)",
                        zIndex: 50,
                        overflow: "hidden",
                        padding: "0.35rem 0",
                      }}
                    >
                      <div
                        style={{
                          padding: "0.25rem 0.85rem",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          color: "#64748b",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Filter
                      </div>
                      {FILTER_OPTIONS.map((opt) => {
                        const selected = recruitmentFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={() => {
                              setRecruitmentFilter(opt.value);
                              setFilterOpen(false);
                            }}
                            style={{
                              width: "100%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "0.45rem 0.85rem",
                              background: selected ? "#eff6ff" : "transparent",
                              color: selected ? "#1d4ed8" : "#374151",
                              border: "none",
                              fontSize: "0.83rem",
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
                      {setSortBy && (
                        <>
                          <div style={{ borderTop: "1px solid #e5e7eb", margin: "0.35rem 0" }} />
                          <div
                            style={{
                              padding: "0.25rem 0.85rem",
                              fontSize: "0.68rem",
                              fontWeight: 700,
                              color: "#64748b",
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.35rem",
                            }}
                          >
                            <FaSort style={{ fontSize: "0.68rem" }} /> Sort By
                          </div>
                          {SORT_OPTIONS.map((opt) => {
                            const selected = sortBy === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                role="menuitemradio"
                                aria-checked={selected}
                                onClick={() => {
                                  setSortBy(opt.value);
                                  setFilterOpen(false);
                                }}
                                style={{
                                  width: "100%",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "0.45rem 0.85rem",
                                  background: selected ? "#eff6ff" : "transparent",
                                  color: selected ? "#1d4ed8" : "#374151",
                                  border: "none",
                                  fontSize: "0.83rem",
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
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <button
              className="admin-nav-button add-company"
              onClick={() => setShowForm(true)}
              style={{ flexShrink: 0 }}
            >
              <FaPlus className="admin-nav-icon" />
              Add Company
            </button>
          </>
        )}
        <Link
          to="/admin/students"
          className="admin-nav-button manage-students"
          style={{ flexShrink: 0 }}
        >
          <FaUsers className="admin-nav-icon" />
          Manage Students
        </Link>
        <button
          className="admin-nav-button round-insights"
          onClick={() => setShowRoundInsights(true)}
          title="Round Insights"
          style={{ flexShrink: 0 }}
        >
          Round Insights
        </button>
      </div>
      <button className="admin-nav-button logout" onClick={handleLogout} style={{ flexShrink: 0 }}>
        <FaSignOutAlt className="admin-nav-icon" />
        Logout
      </button>
    </div>
  );
};

export default CompanyNavbar;
