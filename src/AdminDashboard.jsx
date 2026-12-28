import React, { useEffect, useState } from "react";
import Head from "next/head";
import {
  FaFileExcel,
  FaSignOutAlt,
  FaChevronDown,
  FaHistory,
  FaPlus,
  FaTimes,
  FaDownload,
  FaTrashAlt,
  FaArrowRight,
  FaExclamationTriangle,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Vcet from "./assets/VCET Logo.jpg";
import CSE from "./assets/CSE LOGO.jpg";
import "./styles/AdminDashboard.css";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Loader from "./components/Loader";
import { API_BASE_URL, getAdminAuthHeaders, clearAdminSession } from "./config/api";
import {
  downloadStudentImportTemplate,
  parseStudentBatchExcel,
} from "./utils/studentBatchImport";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [databases, setDatabases] = useState([]);
  const [overviewSummary, setOverviewSummary] = useState(null);
  const [overviewBatches, setOverviewBatches] = useState([]);
  const [overviewError, setOverviewError] = useState(false);

  // Password-protected Delete Batch popup state
  const [batchToDelete, setBatchToDelete] = useState(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeletingBatch, setIsDeletingBatch] = useState(false);

  // Consolidated Add Batch + Student Excel Import popup state
  const [showAddBatchModal, setShowAddBatchModal] = useState(false);
  const [draftStartYear, setDraftStartYear] = useState("");
  const [draftEndYear, setDraftEndYear] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDB = async () => {
    setIsLoading(true);
    setOverviewError(false);
    try {
      const [dbRes, ovRes] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/databases`),
        axios.get(`${API_BASE_URL}/api/admin/batches-overview`, {
          headers: getAdminAuthHeaders(),
        }),
      ]);
      if (dbRes.status === "fulfilled") {
        setDatabases(dbRes.value.data || []);
      }
      if (ovRes.status === "fulfilled") {
        setOverviewSummary(ovRes.value.data?.summary || null);
        setOverviewBatches(ovRes.value.data?.batches || []);
      } else {
        setOverviewError(true);
      }
    } catch (err) {
      console.error("Error fetching databases:", err);
      setOverviewError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDeleteModal = (batch, e) => {
    e.stopPropagation();
    setIsDropdownOpen(false);
    const enriched =
      overviewBatches.find((b) => String(b.endYear) === String(batch.endYear)) || batch;
    setBatchToDelete(enriched);
    setDeletePassword("");
    setDeleteError("");
  };

  const handleCloseDeleteModal = () => {
    if (isDeletingBatch) return;
    setBatchToDelete(null);
    setDeletePassword("");
    setDeleteError("");
  };

  const handleConfirmDeleteBatch = async (e) => {
    e.preventDefault();
    if (!batchToDelete || !deletePassword.trim() || isDeletingBatch) return;
    setIsDeletingBatch(true);
    setDeleteError("");
    try {
      await axios.delete(
        `${API_BASE_URL}/api/admin/batches/${batchToDelete.endYear}`,
        {
          headers: getAdminAuthHeaders(),
          data: { password: deletePassword },
        }
      );

      // Clear selectedYear only if the deleted batch was the active one
      if (String(localStorage.getItem("selectedYear") || "") === String(batchToDelete.endYear)) {
        localStorage.removeItem("selectedYear");
      }
      toast.success(
        `Batch ${batchToDelete.startYear}–${batchToDelete.endYear} deleted permanently.`
      );
      setBatchToDelete(null);
      setDeletePassword("");
      await fetchDB();
    } catch (err) {
      setDeleteError(
        err.response?.data?.error || "Failed to delete batch. Please try again."
      );
    } finally {
      setIsDeletingBatch(false);
    }
  };

  useEffect(() => {
    fetchDB();
  }, []);

  const handleLogout = () => {
    clearAdminSession();
    window.location.href = "/";
  };

  const resetModal = () => {
    setDraftStartYear("");
    setDraftEndYear("");
    setSelectedFile(null);
    setPreview(null);
    setIsParsingFile(false);
    setIsSubmitting(false);
  };

  const handleOpenAddBatch = () => {
    resetModal();
    setShowAddBatchModal(true);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setShowAddBatchModal(false);
    resetModal();
  };

  const trimmedStart = String(draftStartYear).trim();
  const trimmedEnd = String(draftEndYear).trim();
  const startNum = Number(trimmedStart);
  const endNum = Number(trimmedEnd);
  const isStartValid = /^\d{4}$/.test(trimmedStart);
  const isEndValid = /^\d{4}$/.test(trimmedEnd);
  const isRangeValid = isStartValid && isEndValid && endNum > startNum;
  const targetDbName = isEndValid ? `batch-${endNum}` : "";
  const isDuplicateBatch =
    isRangeValid &&
    databases.some(
      (b) => String(b.endYear) === String(endNum) || b.name === targetDbName
    );

  const batchValidationError =
    trimmedStart === "" && trimmedEnd === ""
      ? ""
      : !isStartValid
      ? "Enter a valid 4-digit admission year."
      : !isEndValid
      ? "Enter a valid 4-digit graduation year."
      : endNum <= startNum
      ? "Graduation year must be greater than admission year."
      : isDuplicateBatch
      ? `Batch database ${targetDbName} already exists.`
      : "";

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setIsParsingFile(true);
    setPreview(null);
    try {
      const parsed = await parseStudentBatchExcel(file, isEndValid ? trimmedEnd : "");
      setPreview(parsed);
    } catch {
      setPreview({
        totalRecords: 0,
        validCount: 0,
        invalidCount: 1,
        duplicates: [],
        errors: ["Failed to read Excel file. Please use Student_Import_Template.xlsx."],
        previewRows: [],
      });
    } finally {
      setIsParsingFile(false);
      event.target.value = "";
    }
  };

  const canSubmitImport =
    isRangeValid &&
    !isDuplicateBatch &&
    Boolean(selectedFile) &&
    Boolean(preview) &&
    preview.validCount > 0 &&
    preview.invalidCount === 0 &&
    preview.duplicates.length === 0 &&
    !isParsingFile &&
    !isSubmitting;

  const handleCreateBatchAndImport = async (e) => {
    e.preventDefault();
    if (!canSubmitImport) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("excel", selectedFile);
      formData.append("year", trimmedEnd);

      const res = await axios.post(`${API_BASE_URL}/api/student/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...getAdminAuthHeaders(),
        },
      });

      const inserted = res.data?.inserted ?? preview.validCount;
      localStorage.setItem("selectedYear", trimmedEnd);
      toast.success(`Batch ${startNum}–${endNum} created with ${inserted} student record(s).`);
      setShowAddBatchModal(false);
      resetModal();
      await fetchDB();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create batch and import Excel file.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBatchSelect = async (batch) => {
    setIsLoading(true);
    try {
      await axios.get(`${API_BASE_URL}/getdbprevious?year=${batch.endYear}`);
      localStorage.setItem("selectedYear", batch.endYear);
      navigate("/admin/companies", { state: { batch } });
    } catch (err) {
      console.error(err);
      toast.error("Failed to open selected batch.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-animation p-4 relative overflow-hidden">
      <Head>
        <title>VCET Placement Portal | Admin Dashboard</title>
        <meta
          name="description"
          content="Admin dashboard for managing student placements, company details, and recruitment processes at VCET"
        />
      </Head>

      <div className="absolute inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-1"></div>
        <div className="absolute top-40 -left-20 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-2"></div>
        <div className="absolute -bottom-40 left-40 w-80 h-80 bg-teal-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-3"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* College Header */}
        <div className="admin-college-header">
          <img src={Vcet} alt="VCET Logo" className="admin-college-logo" />
          <div className="admin-college-info">
            <h1 className="admin-college-name">
              Velammal College of Engineering and Technology
            </h1>
            <p className="admin-college-subtitle">
              Department of Computer Science and Engineering
            </p>
            <p className="admin-subtitle">Admin Portal</p>
          </div>
          <img src={CSE} alt="CSE Logo" className="admin-college-logo" />
        </div>
        <ToastContainer />

        {/* Navigation — Green Add Batch Button */}
        <div className="admin-navbar">
          <button
            type="button"
            className="excel-import-button"
            onClick={handleOpenAddBatch}
          >
            <FaPlus className="admin-nav-icon" />
            Add Batch
          </button>

          <div className="admin-previous-batches">
            <button
              className="admin-previous-batches-button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <FaHistory className="admin-nav-icon" />
              Previous Batches
              <FaChevronDown
                className={`admin-dropdown-icon ${isDropdownOpen ? "open" : ""}`}
              />
            </button>
            {isDropdownOpen && (
              <div className="admin-previous-batches-menu">
                {databases.map((batch) => (
                  <div
                    key={batch.id}
                    className="admin-previous-batches-item"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                      padding: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleBatchSelect(batch)}
                      style={{
                        flex: 1,
                        textAlign: "left",
                        background: "transparent",
                        border: "none",
                        color: "inherit",
                        font: "inherit",
                        padding: "0.65rem 0.9rem",
                        cursor: "pointer",
                      }}
                    >
                      {batch.startYear} - {batch.endYear}
                    </button>
                    <button
                      type="button"
                      title={`Delete batch ${batch.startYear}–${batch.endYear}`}
                      aria-label={`Delete batch ${batch.startYear}–${batch.endYear}`}
                      onClick={(e) => handleOpenDeleteModal(batch, e)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#dc2626",
                        padding: "0.5rem 0.75rem",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <FaTrashAlt style={{ fontSize: "0.8rem" }} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button className="admin-nav-button logout" onClick={handleLogout}>
            <FaSignOutAlt className="admin-nav-icon" />
            Logout
          </button>
        </div>

        {/* Informative Admin Dashboard Batch Overview */}
        <div className="admin-dashboard-content" style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.45rem", fontWeight: 700, color: "#ffffff" }}>
              Welcome, Admin
            </h2>
            {overviewError && (
              <span style={{ fontSize: "0.82rem", color: "#b91c1c", fontWeight: 600 }}>
                Unable to load batch statistics.
              </span>
            )}
          </div>

          {/* 4 Overall Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.95rem" }}>
            {[
              { label: "Total Batches", value: overviewSummary?.totalBatches ?? databases.length },
              { label: "Total Students", value: overviewSummary?.totalStudents ?? "—" },
              { label: "Total Companies", value: overviewSummary?.totalCompanies ?? "—" },
              { label: "Students Placed", value: overviewSummary?.studentsPlaced ?? "—", color: "#059669" },
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "14px",
                  padding: "1.1rem 1.2rem",
                  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.05)",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.4px" }}>
                  {card.label}
                </div>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: card.color || "#1e293b", marginTop: "0.2rem" }}>
                  {card.value}
                </div>
              </div>
            ))}
          </div>

          {/* Available Batches Cards */}
          {overviewBatches.length === 0 && !isLoading ? (
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "1.75rem", textAlign: "center" }}>
              <p style={{ margin: "0 0 0.85rem", color: "#64748b", fontSize: "0.92rem" }}>
                No batches found yet. Create your first batch to get started.
              </p>
              <button type="button" className="excel-import-button" onClick={handleOpenAddBatch}>
                <FaPlus /> Add Batch
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
              {overviewBatches.map((batch) => (
                <div
                  key={batch.name}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "16px",
                    padding: "1.2rem 1.3rem",
                    boxShadow: "0 2px 10px rgba(15, 23, 42, 0.06)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.85rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "#182334" }}>
                      Batch {batch.startYear}–{batch.endYear}
                    </h3>
                    {batch.available && (
                      <span
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          padding: "0.2rem 0.6rem",
                          borderRadius: "999px",
                          background: batch.studentsPlaced > 0 ? "#dcfce7" : "#f1f5f9",
                          color: batch.studentsPlaced > 0 ? "#166534" : "#475569",
                        }}
                      >
                        {batch.placementPercentage}% Placed
                      </span>
                    )}
                  </div>

                  {batch.available ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem 0.85rem", fontSize: "0.84rem", color: "#475569" }}>
                      <div>Students: <strong style={{ color: "#1e293b" }}>{batch.totalStudents}</strong></div>
                      <div>Companies: <strong style={{ color: "#1e293b" }}>{batch.totalCompanies}</strong></div>
                      <div>Interested: <strong style={{ color: "#1e293b" }}>{batch.placementInterested}</strong></div>
                      <div>Placed: <strong style={{ color: "#059669" }}>{batch.studentsPlaced}</strong></div>
                    </div>
                  ) : (
                    <div style={{ fontSize: "0.82rem", color: "#b91c1c" }}>
                      Statistics unavailable for this batch.
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "auto" }}>
                    <button
                      type="button"
                      onClick={() => handleBatchSelect(batch)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        padding: "0.48rem 0.95rem",
                        borderRadius: "8px",
                        border: "none",
                        background: "#2563eb",
                        color: "#ffffff",
                        fontSize: "0.84rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Manage Batch <FaArrowRight style={{ fontSize: "0.75rem" }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Consolidated Add Batch + Student Excel Import Popup */}
      {showAddBatchModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(4px)",
            zIndex: 1200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-batch-modal-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#f8f9fc",
              border: "1px solid #e1e5ec",
              borderRadius: "16px",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.24)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "1rem 1.25rem",
                borderBottom: "1px solid #e1e5ec",
                background: "#ffffff",
              }}
            >
              <h3
                id="add-batch-modal-title"
                style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#182334" }}
              >
                Add Batch
              </h3>
              <button
                type="button"
                aria-label="Close Add Batch modal"
                onClick={handleCloseModal}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#64748b",
                  cursor: "pointer",
                  fontSize: "1rem",
                  padding: "0.2rem",
                  display: "inline-flex",
                }}
              >
                <FaTimes />
              </button>
            </div>

            <form
              onSubmit={handleCreateBatchAndImport}
              style={{ padding: "1.2rem 1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              {/* Batch Information */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                <div>
                  <label
                    htmlFor="batch-admission-year"
                    style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}
                  >
                    Admission Year
                  </label>
                  <input
                    id="batch-admission-year"
                    type="number"
                    min="1900"
                    max="2199"
                    value={draftStartYear}
                    onChange={(e) => setDraftStartYear(e.target.value)}
                    placeholder="e.g. 2024"
                    required
                    style={{
                      width: "100%",
                      padding: "0.52rem 0.75rem",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#182334",
                      fontSize: "0.88rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="batch-graduation-year"
                    style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}
                  >
                    Graduation Year
                  </label>
                  <input
                    id="batch-graduation-year"
                    type="number"
                    min="1900"
                    max="2199"
                    value={draftEndYear}
                    onChange={(e) => {
                      setDraftEndYear(e.target.value);
                      if (selectedFile) {
                        parseStudentBatchExcel(selectedFile, e.target.value.trim())
                          .then(setPreview)
                          .catch(() => {});
                      }
                    }}
                    placeholder="e.g. 2028"
                    required
                    style={{
                      width: "100%",
                      padding: "0.52rem 0.75rem",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#182334",
                      fontSize: "0.88rem",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {batchValidationError && (
                <div style={{ fontSize: "0.8rem", color: "#b91c1c", fontWeight: 600 }}>
                  {batchValidationError}
                </div>
              )}

              {isRangeValid && !isDuplicateBatch && (
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e1e5ec",
                    borderRadius: "10px",
                    padding: "0.7rem 0.9rem",
                    fontSize: "0.82rem",
                    color: "#334155",
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <span><strong style={{ color: "#182334" }}>Batch:</strong> {startNum}–{endNum}</span>
                  <span><strong style={{ color: "#182334" }}>Duration:</strong> {endNum - startNum} Year{endNum - startNum === 1 ? "" : "s"}</span>
                  <span><strong style={{ color: "#182334" }}>DB:</strong> {targetDbName}</span>
                </div>
              )}

              {/* Student Excel Import */}
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e1e5ec",
                  borderRadius: "12px",
                  padding: "0.95rem 1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#182334" }}>
                    Student Excel Import
                  </span>
                  <button
                    type="button"
                    onClick={downloadStudentImportTemplate}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      background: "transparent",
                      border: "none",
                      color: "#2563eb",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    <FaDownload /> Download Template
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                  <input
                    id="batch-student-excel"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileSelected}
                    style={{ display: "none" }}
                  />
                  <label
                    htmlFor="batch-student-excel"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      padding: "0.46rem 0.9rem",
                      borderRadius: "8px",
                      background: "#15803d",
                      color: "#ffffff",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <FaFileExcel /> {selectedFile ? "Replace File" : "Choose Excel File"}
                  </label>
                  {selectedFile && (
                    <>
                      <span style={{ fontSize: "0.8rem", color: "#334155", fontWeight: 500 }}>
                        {selectedFile.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreview(null);
                        }}
                        title="Remove file"
                        style={{ background: "transparent", border: "none", color: "#dc2626", cursor: "pointer", padding: "0.15rem", display: "inline-flex" }}
                      >
                        <FaTrashAlt />
                      </button>
                    </>
                  )}
                </div>

                {isParsingFile && (
                  <div style={{ fontSize: "0.8rem", color: "#475569" }}>Parsing Excel file...</div>
                )}

                {preview && !isParsingFile && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", borderTop: "1px solid #e1e5ec", paddingTop: "0.7rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.45rem", textAlign: "center" }}>
                      <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.4rem" }}>
                        <div style={{ fontSize: "0.68rem", color: "#64748b" }}>Total</div>
                        <div style={{ fontSize: "1rem", fontWeight: 700, color: "#182334" }}>{preview.totalRecords}</div>
                      </div>
                      <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", padding: "0.4rem" }}>
                        <div style={{ fontSize: "0.68rem", color: "#166534" }}>Valid</div>
                        <div style={{ fontSize: "1rem", fontWeight: 700, color: "#15803d" }}>{preview.validCount}</div>
                      </div>
                      <div style={{ background: preview.invalidCount > 0 ? "#fef2f2" : "#f8fafc", border: `1px solid ${preview.invalidCount > 0 ? "#fecaca" : "#e2e8f0"}`, borderRadius: "8px", padding: "0.4rem" }}>
                        <div style={{ fontSize: "0.68rem", color: preview.invalidCount > 0 ? "#991b1b" : "#64748b" }}>Invalid</div>
                        <div style={{ fontSize: "1rem", fontWeight: 700, color: preview.invalidCount > 0 ? "#dc2626" : "#182334" }}>{preview.invalidCount}</div>
                      </div>
                      <div style={{ background: preview.duplicates.length > 0 ? "#fef3c7" : "#f8fafc", border: `1px solid ${preview.duplicates.length > 0 ? "#fde68a" : "#e2e8f0"}`, borderRadius: "8px", padding: "0.4rem" }}>
                        <div style={{ fontSize: "0.68rem", color: preview.duplicates.length > 0 ? "#92400e" : "#64748b" }}>Duplicates</div>
                        <div style={{ fontSize: "1rem", fontWeight: 700, color: preview.duplicates.length > 0 ? "#b45309" : "#182334" }}>{preview.duplicates.length}</div>
                      </div>
                    </div>

                    {preview.errors.length > 0 && (
                      <div style={{ fontSize: "0.76rem", color: "#b91c1c", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "0.5rem 0.65rem" }}>
                        {preview.errors.map((err, i) => (
                          <div key={i}>{err}</div>
                        ))}
                      </div>
                    )}

                    {preview.previewRows.length > 0 && (
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.76rem" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid #cbd5e1", textAlign: "left", color: "#475569" }}>
                              <th style={{ padding: "0.3rem" }}>Reg. No.</th>
                              <th style={{ padding: "0.3rem" }}>Name</th>
                              <th style={{ padding: "0.3rem" }}>Branch</th>
                              <th style={{ padding: "0.3rem" }}>CGPA</th>
                            </tr>
                          </thead>
                          <tbody>
                            {preview.previewRows.map((row) => (
                              <tr key={row.row} style={{ borderBottom: "1px solid #f1f5f9", color: row.valid ? "#182334" : "#b91c1c" }}>
                                <td style={{ padding: "0.3rem" }}>{row.regNo}</td>
                                <td style={{ padding: "0.3rem" }}>{row.name}</td>
                                <td style={{ padding: "0.3rem" }}>{row.branch}</td>
                                <td style={{ padding: "0.3rem" }}>{row.cgpa}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                <p style={{ margin: 0, fontSize: "0.74rem", color: "#64748b" }}>
                  Note: MongoDB creates the persistent <code>batch-YYYY</code> database when valid student records are imported. Existing batches remain unaffected.
                </p>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  style={{
                    padding: "0.48rem 0.95rem",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSubmitImport}
                  style={{
                    padding: "0.48rem 1.05rem",
                    borderRadius: "8px",
                    border: "none",
                    background: canSubmitImport ? "#2563eb" : "#94a3b8",
                    color: "#ffffff",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    cursor: canSubmitImport ? "pointer" : "not-allowed",
                  }}
                >
                  {isSubmitting ? "Creating & Importing..." : "Create Batch & Import"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password-Protected Delete Batch Confirmation Popup */}
      {batchToDelete && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(4px)",
            zIndex: 1250,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={handleCloseDeleteModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-batch-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "460px",
              background: "#f8f9fc",
              border: "1px solid #e1e5ec",
              borderRadius: "16px",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "1rem 1.25rem",
                background: "#ffffff",
                borderBottom: "1px solid #e1e5ec",
              }}
            >
              <h3 id="delete-batch-title" style={{ margin: 0, fontSize: "1.08rem", fontWeight: 700, color: "#991b1b", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                <FaExclamationTriangle /> Delete Batch
              </h3>
              <button
                type="button"
                aria-label="Close delete batch modal"
                onClick={handleCloseDeleteModal}
                style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer", fontSize: "1rem", padding: "0.2rem" }}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteBatch} style={{ padding: "1.2rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "#1e293b", lineHeight: 1.45 }}>
                You are about to permanently delete{" "}
                <strong>Batch {batchToDelete.startYear}–{batchToDelete.endYear}</strong>{" "}
                (<code>{batchToDelete.name || `batch-${batchToDelete.endYear}`}</code>). This action cannot be undone.
              </p>

              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "10px",
                  padding: "0.75rem 0.9rem",
                  fontSize: "0.82rem",
                  color: "#7f1d1d",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.35rem 0.75rem",
                }}
              >
                <div>Students: <strong>{batchToDelete.totalStudents ?? "Unavailable"}</strong></div>
                <div>Companies: <strong>{batchToDelete.totalCompanies ?? "Unavailable"}</strong></div>
                <div>Shortlists: <strong>{batchToDelete.shortlistCount ?? "Unavailable"}</strong></div>
                <div>Final Selections: <strong>{batchToDelete.finalSelectedCount ?? "Unavailable"}</strong></div>
              </div>

              <div>
                <label
                  htmlFor="confirm-delete-admin-password"
                  style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.3rem" }}
                >
                  Confirm Admin Password
                </label>
                <input
                  id="confirm-delete-admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter admin password"
                  required
                  style={{
                    width: "100%",
                    padding: "0.52rem 0.75rem",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#182334",
                    fontSize: "0.88rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {deleteError && (
                <div style={{ fontSize: "0.8rem", color: "#b91c1c", fontWeight: 600 }}>
                  {deleteError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
                <button
                  type="button"
                  onClick={handleCloseDeleteModal}
                  disabled={isDeletingBatch}
                  style={{
                    padding: "0.48rem 0.95rem",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!deletePassword.trim() || isDeletingBatch}
                  style={{
                    padding: "0.48rem 1rem",
                    borderRadius: "8px",
                    border: "none",
                    background: !deletePassword.trim() || isDeletingBatch ? "#f87171" : "#dc2626",
                    color: "#ffffff",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    cursor: !deletePassword.trim() || isDeletingBatch ? "not-allowed" : "pointer",
                  }}
                >
                  {isDeletingBatch ? "Deleting..." : "Delete Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isLoading && <Loader message="Loading data..." />}
    </div>
  );
};

export default AdminDashboard;
