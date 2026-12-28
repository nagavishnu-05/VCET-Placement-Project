import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FaTimes,
  FaSearch,
  FaFileExcel,
  FaInfoCircle,
  FaDownload,
  FaTasks,
  FaEllipsisV,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { API_BASE_URL, getAdminAuthHeaders } from "../../../config/api";
import {
  downloadShortlistTemplate,
  parseUnifiedExcelFile,
} from "../../../utils/excelTemplates";
import CustomDropdown from "../../../components/CustomDropdown";

const StudentRoundsPopup = ({
  showStudentPopup,
  selectedCompany,
  students,
  searchQuery,
  setSearchQuery,
  exportFilter,
  setExportFilter,
  selectedRoles,
  setSelectedRoles,
  isLoading,
  handleClosePopup,
  handleRoundStatusChange,
  handleFinalStatusToggle,
  handleFinalStatusChange,
  calculateFinalStatus,
  onViewStudentDetails,
  year,
  onRefreshCompany,
}) => {
  // Compact 2-item three-dot menu & unified Import Excel modal
  const [menuOpen, setMenuOpen] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const menuRef = useRef(null);

  // Unified import state ("shortlist" | "round1" | "round2" | ...)
  const fileInputRef = useRef(null);
  const [importTarget, setImportTarget] = useState("shortlist");
  const [parsedFile, setParsedFile] = useState(null); // { hasResultColumn, method, registerNumbers, rows, fileName }
  const [preview, setPreview] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isApplyingImport, setIsApplyingImport] = useState(false);

  // Bulk mode toggle (hidden by default; checkbox selection when active)
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelectedIds, setBulkSelectedIds] = useState([]);
  const [bulkRound, setBulkRound] = useState("round1");
  const [pendingBulkResult, setPendingBulkResult] = useState(null); // null | "selected" | "rejected"
  const [isApplyingBulk, setIsApplyingBulk] = useState(false);

  const resetImportState = () => {
    setParsedFile(null);
    setPreview(null);
  };

  useEffect(() => {
    setMenuOpen(false);
    setShowImportModal(false);
    setImportTarget("shortlist");
    resetImportState();
    setBulkMode(false);
    setBulkSelectedIds([]);
    setBulkRound("round1");
    setPendingBulkResult(null);
  }, [showStudentPopup, selectedCompany?._id]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  if (!showStudentPopup || !selectedCompany) return null;

  const isShortlistTarget = importTarget === "shortlist";
  const targetRoundLabel = isShortlistTarget ? "" : importTarget.replace("round", "Round ");

  const filteredStudents = students.filter(
    (student) =>
      student?.name?.toLowerCase?.().includes(searchQuery.toLowerCase()) ||
      String(student?.regNo || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isFiltered = searchQuery.trim().length > 0;
  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => bulkSelectedIds.includes(s.id));

  const toggleSelectAllFiltered = (checked) => {
    if (checked) {
      const ids = filteredStudents.map((s) => s.id);
      setBulkSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    } else {
      const filteredSet = new Set(filteredStudents.map((s) => s.id));
      setBulkSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    }
  };

  const handleExport = () => {
    if (!students || students.length === 0) return;

    let exportSource = students;
    let fileName = `${selectedCompany.name}_Student_Status.xlsx`;
    let roundNumber = null;

    if (exportFilter === "selected") {
      exportSource = students.filter(
        (s) => calculateFinalStatus(s.rounds[selectedCompany._id] || {}, selectedCompany.rounds) === "selected"
      );
    } else if (exportFilter === "rejected") {
      exportSource = students.filter(
        (s) => calculateFinalStatus(s.rounds[selectedCompany._id] || {}, selectedCompany.rounds) === "rejected"
      );
    } else if (exportFilter.startsWith("Round ")) {
      roundNumber = parseInt(exportFilter.split(" ")[1]);
      exportSource = students.filter((s) => {
        const rounds = s.rounds[selectedCompany._id] || {};
        return rounds[`round${roundNumber}`] === "selected";
      });
      fileName = `${selectedCompany.name}_Round_${roundNumber}.xlsx`;
    }

    const exportData = exportSource.map((student, index) => {
      const rounds = student.rounds[selectedCompany._id] || {};
      if (exportFilter.startsWith("Round ")) {
        return { "S.No": index + 1, Name: student.name };
      }
      const row = {
        "S.No": index + 1,
        "Reg. No.": student.regNo,
        Name: student.name,
      };
      for (let i = 1; i <= selectedCompany.rounds; i++) {
        const key = `round${i}`;
        const val = rounds[key] || "rejected";
        row[`Round ${i}`] = val.charAt(0).toUpperCase() + val.slice(1);
      }
      const finalStatus = calculateFinalStatus(rounds, selectedCompany.rounds);
      row["Final Status"] = finalStatus.charAt(0).toUpperCase() + finalStatus.slice(1);
      row["Role"] = selectedRoles[student.id]?.[selectedCompany._id] || "";
      return row;
    });

    if (exportData.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Student Rounds");
    XLSX.writeFile(wb, fileName);
  };

  // --- Bulk Round Update ---
  const handleConfirmBulkUpdate = async () => {
    if (bulkSelectedIds.length === 0 || !pendingBulkResult) return;
    setIsApplyingBulk(true);
    try {
      await axios.put(
        `${API_BASE_URL}/api/shortlist/bulk-round-update`,
        {
          year,
          companyId: selectedCompany._id,
          roundKey: bulkRound,
          studentIds: bulkSelectedIds,
          result: pendingBulkResult === "selected",
        },
        { headers: getAdminAuthHeaders() }
      );
      toast.success(
        `Updated ${bulkRound.replace("round", "Round ")} to ${pendingBulkResult} for ${bulkSelectedIds.length} student(s).`
      );
      setBulkSelectedIds([]);
      setPendingBulkResult(null);
      setBulkMode(false);
      await onRefreshCompany?.(selectedCompany);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to apply bulk update");
    } finally {
      setIsApplyingBulk(false);
    }
  };

  // --- Unified Excel Import ---
  const runPreview = async (target, fileData) => {
    if (target === "shortlist") {
      const res = await axios.post(
        `${API_BASE_URL}/api/shortlist/import-preview`,
        {
          year,
          companyId: selectedCompany._id,
          registerNumbers: fileData.registerNumbers,
        },
        { headers: getAdminAuthHeaders() }
      );
      setPreview(res.data);
      return;
    }

    const res = await axios.post(
      `${API_BASE_URL}/api/shortlist/import-results-preview`,
      {
        year,
        companyId: selectedCompany._id,
        roundKey: target,
        method: fileData.method,
        rows: fileData.rows,
      },
      { headers: getAdminAuthHeaders() }
    );
    setPreview(res.data);
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsParsing(true);
    try {
      const parsed = await parseUnifiedExcelFile(file);
      if (!parsed.rows.length) {
        toast.warn("No register numbers found in the uploaded file.");
        return;
      }
      const fileData = { ...parsed, fileName: file.name };
      setParsedFile(fileData);
      await runPreview(importTarget, fileData);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || "Failed to read Excel file");
    } finally {
      setIsParsing(false);
    }
  };

  const handleTargetChange = async (nextTarget) => {
    setImportTarget(nextTarget);
    setPreview(null);
    if (parsedFile) {
      setIsParsing(true);
      try {
        await runPreview(nextTarget, parsedFile);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to build preview");
      } finally {
        setIsParsing(false);
      }
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;

    if (isShortlistTarget) {
      const newIds = (preview.newlyShortlisted || []).map((s) => s._id);
      if (newIds.length === 0) {
        toast.info("No new students to add.");
        setShowImportModal(false);
        resetImportState();
        return;
      }
      setIsApplyingImport(true);
      try {
        await axios.post(
          `${API_BASE_URL}/api/shortlist/addshortlist`,
          { year, companyId: selectedCompany._id, studentIds: newIds },
          { headers: getAdminAuthHeaders() }
        );
        toast.success(`Added ${newIds.length} new student(s) to ${selectedCompany.name}.`);
        setShowImportModal(false);
        resetImportState();
        await onRefreshCompany?.(selectedCompany);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to import shortlist");
      } finally {
        setIsApplyingImport(false);
      }
      return;
    }

    const updates = (preview.changes || []).map((c) => ({
      studentId: c.studentId,
      result: c.proposedBoolean,
    }));
    if (updates.length === 0) {
      toast.info("No changes to apply.");
      setShowImportModal(false);
      resetImportState();
      return;
    }

    setIsApplyingImport(true);
    try {
      await axios.put(
        `${API_BASE_URL}/api/shortlist/bulk-round-update`,
        {
          year,
          companyId: selectedCompany._id,
          roundKey: importTarget,
          updates,
        },
        { headers: getAdminAuthHeaders() }
      );
      toast.success(`Applied ${updates.length} update(s) to ${targetRoundLabel}.`);
      setShowImportModal(false);
      resetImportState();
      await onRefreshCompany?.(selectedCompany);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to apply round result updates");
    } finally {
      setIsApplyingImport(false);
    }
  };

  const closeImportModal = () => {
    setShowImportModal(false);
    resetImportState();
  };

  const confirmDisabled =
    isApplyingImport ||
    !preview ||
    (isShortlistTarget
      ? (preview.newlyShortlisted?.length || 0) === 0
      : (preview.changes?.length || 0) === 0);

  const confirmCount = isShortlistTarget
    ? preview?.newlyShortlisted?.length || 0
    : preview?.changes?.length || 0;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <h2>{selectedCompany.name.toUpperCase()} - Student Rounds</h2>
          <button className="admin-modal-close" onClick={handleClosePopup}>
            <FaTimes />
          </button>
        </div>

        {/* Original Compact Toolbar */}
        <div className="admin-export-container">
          <div className="admin-search-container">
            <FaSearch className="admin-search-icon" />
            <input
              type="text"
              placeholder="Search students..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="admin-export-actions" style={{ alignItems: "center" }}>
            <CustomDropdown
              value={exportFilter}
              onChange={(val) => setExportFilter(val)}
              ariaLabel="Filter students"
              height="38px"
              minWidth="145px"
              options={[
                { value: "all", label: "All students" },
                { value: "selected", label: "Selected only" },
                { value: "rejected", label: "Rejected only" },
                ...[...Array(selectedCompany.rounds)].map((_, i) => ({
                  value: `Round ${i + 1}`,
                  label: `Round ${i + 1}`,
                })),
              ]}
            />

            <button className="admin-export-excel-button" onClick={handleExport}>
              <FaFileExcel className="admin-excel-icon" />
              Export to Excel
            </button>

            <button
              className="admin-submit-student-button"
              onClick={handleFinalStatusChange}
              disabled={isLoading}
            >
              {isLoading ? "Saving..." : "Submit Updates"}
            </button>

            {/* Minimal 2-Item Three-Dot Actions Menu */}
            <div ref={menuRef} style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="More actions"
                aria-expanded={menuOpen}
                title="More actions"
                style={{
                  background: "transparent",
                  border: "none",
                  padding: "0.25rem",
                  boxShadow: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: menuOpen || bulkMode ? "#2563eb" : "#374151",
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
                    minWidth: "175px",
                    background: "#ffffff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.14)",
                    zIndex: 60,
                    padding: "0.3rem 0",
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setImportTarget("shortlist");
                      resetImportState();
                      setShowImportModal(true);
                    }}
                    style={menuItemStyle}
                  >
                    <FaFileExcel style={{ fontSize: "0.8rem", color: "#15803d" }} />
                    Import Excel
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setBulkMode((prev) => {
                        const next = !prev;
                        if (!next) {
                          setBulkSelectedIds([]);
                          setPendingBulkResult(null);
                        }
                        return next;
                      });
                    }}
                    style={menuItemStyle}
                  >
                    <FaTasks style={{ fontSize: "0.8rem", color: "#2563eb" }} />
                    {bulkMode ? "Exit Bulk Update" : "Bulk Update"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Final Approved Two-Row Neutral Bulk Update Controls */}
        {bulkMode && (
          <div
            style={{
              margin: "16px 1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              fontSize: "0.85rem",
            }}
          >
            {/* First Row: Count + Select all (left) | Clear + Close (right) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.85rem" }}>
                <span style={{ color: "#111827", fontWeight: 700 }}>
                  {bulkSelectedIds.length}{" "}
                  {bulkSelectedIds.length === 1 ? "student" : "students"} selected
                  {isFiltered && (
                    <span style={{ fontWeight: 500, fontSize: "0.78rem", color: "#6b7280", marginLeft: "0.35rem" }}>
                      (of {filteredStudents.length} filtered)
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    toggleSelectAllFiltered(!allFilteredSelected);
                    setPendingBulkResult(null);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    padding: 0,
                  }}
                >
                  {allFilteredSelected ? "Deselect all" : "Select all"}
                </button>
              </div>

              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.9rem" }}>
                {bulkSelectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBulkSelectedIds([]);
                      setPendingBulkResult(null);
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#4b5563",
                      cursor: "pointer",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setBulkMode(false);
                    setBulkSelectedIds([]);
                    setPendingBulkResult(null);
                  }}
                  title="Exit Bulk Update"
                  aria-label="Exit Bulk Update"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#4b5563",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.95rem",
                    padding: "0.15rem",
                    lineHeight: 1,
                  }}
                >
                  <FaTimes />
                </button>
              </div>
            </div>

            {/* Second Row: Round dropdown + Outlined Mark Selected / Mark Rejected */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
              <CustomDropdown
                value={bulkRound}
                onChange={(val) => {
                  setBulkRound(val);
                  setPendingBulkResult(null);
                }}
                ariaLabel="Select target round"
                height="34px"
                minWidth="118px"
                options={[...Array(selectedCompany.rounds)].map((_, i) => ({
                  value: `round${i + 1}`,
                  label: `Round ${i + 1}`,
                }))}
              />

              {!pendingBulkResult ? (
                <>
                  <button
                    type="button"
                    disabled={bulkSelectedIds.length === 0}
                    onClick={() => setPendingBulkResult("selected")}
                    style={{
                      height: "34px",
                      padding: "0 0.9rem",
                      borderRadius: "6px",
                      border: bulkSelectedIds.length === 0 ? "1.5px solid #a7f3d0" : "1.5px solid #10b981",
                      background: "transparent",
                      color: bulkSelectedIds.length === 0 ? "#6ee7b7" : "#059669",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: bulkSelectedIds.length === 0 ? "not-allowed" : "pointer",
                    }}
                  >
                    Mark Selected
                  </button>
                  <button
                    type="button"
                    disabled={bulkSelectedIds.length === 0}
                    onClick={() => setPendingBulkResult("rejected")}
                    style={{
                      height: "34px",
                      padding: "0 0.9rem",
                      borderRadius: "6px",
                      border: bulkSelectedIds.length === 0 ? "1.5px solid #fecaca" : "1.5px solid #ef4444",
                      background: "transparent",
                      color: bulkSelectedIds.length === 0 ? "#fca5a5" : "#dc2626",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: bulkSelectedIds.length === 0 ? "not-allowed" : "pointer",
                    }}
                  >
                    Mark Rejected
                  </button>
                </>
              ) : (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ color: "#1f2937", fontWeight: 600, fontSize: "0.8rem" }}>
                    Update {bulkSelectedIds.length}{" "}
                    {bulkSelectedIds.length === 1 ? "student" : "students"} •{" "}
                    {bulkRound.replace("round", "Round ")} →{" "}
                    {pendingBulkResult === "selected" ? "Selected" : "Rejected"}?
                  </span>
                  <button
                    type="button"
                    disabled={isApplyingBulk}
                    onClick={handleConfirmBulkUpdate}
                    style={{
                      height: "32px",
                      padding: "0 0.8rem",
                      borderRadius: "6px",
                      border: "none",
                      background: "#2563eb",
                      color: "#ffffff",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {isApplyingBulk ? "Saving..." : "Confirm"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingBulkResult(null)}
                    style={{
                      height: "32px",
                      padding: "0 0.7rem",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                      background: "#ffffff",
                      color: "#374151",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Original Student Rounds Table */}
        <div className="admin-students-table-container">
          <table className="admin-students-table" style={{ margin: "0 auto" }}>
            <thead>
              <tr>
                {bulkMode && (
                  <th style={{ textAlign: "center", width: "42px" }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={(e) => toggleSelectAllFiltered(e.target.checked)}
                      style={{ accentColor: "#2563eb", cursor: "pointer" }}
                      title={
                        isFiltered
                          ? `Select all ${filteredStudents.length} filtered students`
                          : `Select all ${students.length} students`
                      }
                      aria-label={isFiltered ? "Select all filtered students" : "Select all students"}
                    />
                  </th>
                )}
                <th>Reg. No.</th>
                <th>Name</th>
                {[...Array(selectedCompany.rounds)].map((_, i) => (
                  <th key={i}>Round {i + 1}</th>
                ))}
                <th>Final Status</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {[...filteredStudents]
                .sort((a, b) => {
                  const roundsA = a.rounds[selectedCompany._id] || {};
                  const roundsB = b.rounds[selectedCompany._id] || {};

                  const finalA = calculateFinalStatus(roundsA, selectedCompany.rounds);
                  const finalB = calculateFinalStatus(roundsB, selectedCompany.rounds);

                  const statusOrder = { selected: 0, rejected: 1 };
                  if (statusOrder[finalA] !== statusOrder[finalB]) {
                    return statusOrder[finalA] - statusOrder[finalB];
                  }

                  const getProgress = (rounds) => {
                    let progress = 0;
                    for (let i = 1; i <= selectedCompany.rounds; i++) {
                      if (rounds[`round${i}`] === "selected") {
                        progress = i;
                      } else {
                        break;
                      }
                    }
                    return progress;
                  };

                  const progressA = getProgress(roundsA);
                  const progressB = getProgress(roundsB);

                  if (progressA !== progressB) {
                    return progressB - progressA;
                  }

                  return a.regNo - b.regNo;
                })
                .map((student) => {
                  const rounds = student.rounds[selectedCompany._id] || {};
                  const finalStatus = calculateFinalStatus(rounds, selectedCompany.rounds);
                  const isChecked = bulkSelectedIds.includes(student.id);

                  return (
                    <tr
                      key={`${student.id}-${student.roleId || "legacy"}`}
                      style={bulkMode && isChecked ? { backgroundColor: "#eff6ff" } : undefined}
                    >
                      {bulkMode && (
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            style={{ accentColor: "#2563eb", cursor: "pointer" }}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setBulkSelectedIds((prev) => Array.from(new Set([...prev, student.id])));
                              } else {
                                setBulkSelectedIds((prev) => prev.filter((id) => id !== student.id));
                              }
                              setPendingBulkResult(null);
                            }}
                            aria-label={`Select ${student.name}`}
                          />
                        </td>
                      )}
                      <td>{student.regNo}</td>
                      <td>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                          <span>{student.name}</span>
                          {onViewStudentDetails && (
                            <button
                              type="button"
                              onClick={() =>
                                onViewStudentDetails({
                                  _id: student.id,
                                  studentName: student.name,
                                  studentRegisterNumber: student.regNo,
                                })
                              }
                              title="View Student Details"
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "#2563eb",
                                cursor: "pointer",
                                padding: "2px",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <FaInfoCircle />
                            </button>
                          )}
                        </div>
                        {student.roleTitle && (
                          <div style={{ fontSize: "0.72rem", color: "#6b7280" }}>
                            {student.roleTitle}
                          </div>
                        )}
                      </td>
                      {[...Array(selectedCompany.rounds)].map((_, i) => (
                        <td
                          key={`round-${student.id}-${i + 1}`}
                          onClick={() =>
                            handleRoundStatusChange(
                              student.id,
                              `round${i + 1}`,
                              rounds[`round${i + 1}`] || "rejected"
                            )
                          }
                          style={{ cursor: "pointer" }}
                        >
                          <span className={`round-status ${rounds[`round${i + 1}`] || "rejected"}`}>
                            {rounds[`round${i + 1}`] || "rejected"}
                          </span>
                        </td>
                      ))}
                      <td
                        key={`final-status-${student.id}`}
                        onClick={() => handleFinalStatusToggle(student.id, finalStatus)}
                        style={{ cursor: "pointer" }}
                      >
                        <span className={`round-status ${finalStatus}`}>{finalStatus}</span>
                      </td>
                      <td>
                        {finalStatus === "selected" ? (
                          <CustomDropdown
                            compact
                            minWidth="140px"
                            menuAlign="right"
                            placeholder="Select Role"
                            value={selectedRoles[student.id]?.[selectedCompany._id] || ""}
                            onChange={(val) => {
                              setSelectedRoles((prev) => ({
                                ...prev,
                                [student.id]: {
                                  ...(prev[student.id] || {}),
                                  [selectedCompany._id]: val,
                                },
                              }));
                            }}
                            options={[
                              { value: "", label: "Select Role" },
                              { value: "Role Offered", label: "Role Offered" },
                              { value: "Internship", label: "Internship" },
                              { value: "Incubation", label: "Incubation" },
                              { value: "Trainee", label: "Trainee" },
                            ]}
                          />
                        ) : (
                          <span>-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unified Import Excel Modal */}
      {showImportModal && (
        <div className="admin-modal-overlay" style={{ zIndex: 1300 }} onClick={closeImportModal}>
          <div
            className="admin-modal-content"
            style={{ maxWidth: "540px", width: "94%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h2>Import Excel — {selectedCompany.name}</h2>
              <button type="button" className="admin-modal-close" onClick={closeImportModal}>
                <FaTimes />
              </button>
            </div>

            <div style={{ padding: "1.1rem", display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.85rem" }}>
              <div>
                <label htmlFor="unified-import-target" style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.3rem", color: "#374151" }}>
                  Update
                </label>
                <CustomDropdown
                  id="unified-import-target"
                  fullWidth
                  height="38px"
                  value={importTarget}
                  onChange={(val) => handleTargetChange(val)}
                  options={[
                    { value: "shortlist", label: "Initial Company Shortlist" },
                    ...[...Array(selectedCompany.rounds)].map((_, i) => ({
                      value: `round${i + 1}`,
                      label: `Round ${i + 1} Results`,
                    })),
                  ]}
                />
                <p style={{ margin: "0.35rem 0 0", fontSize: "0.76rem", color: "#6b7280" }}>
                  {isShortlistTarget
                    ? "Adds valid matched students without removing existing shortlisted students or round results."
                    : `Records outcomes after ${targetRoundLabel} (does not add new invitees).`}
                </p>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={downloadShortlistTemplate}
                  style={{ background: "transparent", border: "none", color: "#2563eb", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: 0, fontSize: "0.82rem" }}
                >
                  <FaDownload /> Download Template
                </button>
                <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleFileSelected} />
                <button
                  type="button"
                  className="admin-submit-button"
                  disabled={isParsing}
                  onClick={() => fileInputRef.current?.click()}
                  style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
                >
                  {isParsing ? "Reading..." : parsedFile ? "Replace Excel File" : "Choose Excel File"}
                </button>
              </div>

              {parsedFile && (
                <div style={{ fontSize: "0.76rem", color: "#4b5563" }}>
                  File: <strong>{parsedFile.fileName}</strong> • Detected:{" "}
                  <strong>
                    {isShortlistTarget
                      ? "Register Number list"
                      : parsedFile.hasResultColumn
                      ? "Register Number + Result"
                      : "Register Number only (Selected)"}
                  </strong>
                </div>
              )}

              {preview && isShortlistTarget && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", padding: "0.8rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.35rem 0.75rem", color: "#1e293b" }}>
                    <span>Uploaded: <strong>{preview.totalUploaded}</strong></span>
                    <span>Matched: <strong>{preview.matched?.length || 0}</strong></span>
                    <span>New to Add: <strong>{preview.newlyShortlisted?.length || 0}</strong></span>
                    <span>Already Shortlisted: <strong>{preview.alreadyShortlisted?.length || 0}</strong></span>
                    <span>Duplicates: <strong>{preview.duplicates?.length || 0}</strong></span>
                    <span>Unmatched: <strong>{preview.unmatched?.length || 0}</strong></span>
                  </div>
                </div>
              )}

              {preview && !isShortlistTarget && (
                <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", padding: "0.8rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.35rem 0.75rem", color: "#1e293b" }}>
                    <span>Rows: <strong>{preview.totalRows}</strong></span>
                    <span>Changes: <strong>{preview.changes?.length || 0}</strong></span>
                    <span>Unchanged: <strong>{preview.unchanged?.length || 0}</strong></span>
                    <span>Unmatched: <strong>{preview.unmatched?.length || 0}</strong></span>
                    <span>Not Shortlisted: <strong>{preview.notShortlisted?.length || 0}</strong></span>
                    <span>Invalid Result: <strong>{preview.invalidResults?.length || 0}</strong></span>
                    <span>Duplicates / Conflicts: <strong>{(preview.duplicates?.length || 0) + (preview.conflicts?.length || 0)}</strong></span>
                    {parsedFile?.method === "selected_only" && (
                      <span>Omitted Eligible: <strong>{preview.omittedCount || 0}</strong></span>
                    )}
                  </div>
                  {(preview.unusualProgression?.length || 0) > 0 && (
                    <div style={{ marginTop: "0.5rem", padding: "0.45rem 0.6rem", background: "#fef9c3", border: "1px solid #fde047", borderRadius: "6px", fontSize: "0.78rem", color: "#854d0e" }}>
                      <strong>{preview.unusualProgression.length} student(s)</strong> skipped for review (did not clear previous round).
                    </div>
                  )}
                </div>
              )}

              <div className="admin-form-actions" style={{ marginTop: "0.25rem" }}>
                <button
                  type="button"
                  className="admin-submit-button"
                  disabled={confirmDisabled}
                  onClick={handleConfirmImport}
                >
                  {isApplyingImport ? "Applying..." : `Confirm${preview ? ` (${confirmCount})` : ""}`}
                </button>
                <button type="button" className="admin-cancel-button" onClick={closeImportModal}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const menuItemStyle = {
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
};

export default StudentRoundsPopup;
