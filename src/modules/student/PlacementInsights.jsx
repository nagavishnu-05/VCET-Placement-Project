import React, { useEffect, useState } from "react";
import axios from "axios";
import StudentLayout from "./StudentLayout";
import {
    FaBuilding,
    FaUsers,
    FaBriefcase,
    FaCalendarAlt,
    FaUserGraduate,
    FaTimes,
    FaMapMarkerAlt,
    FaRupeeSign,
} from "react-icons/fa";

import { API_BASE_URL } from "../../config/api";

const API_BASE = `${API_BASE_URL}/api/student-portal`;

const PlacementInsights = () => {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [typeFilter, setTypeFilter] = useState("ALL");

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("studentToken");
            if (!token) return;
            try {
                const res = await axios.get(`${API_BASE}/all-companies`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setCompanies(res.data);
            } catch (err) {
                console.error("Insights fetch error:", err);
                if (err.response?.status === 401) {
                    localStorage.removeItem("studentToken");
                    window.location.href = "/";
                }
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) {
        return (
            <StudentLayout>
                <div className="student-loading">
                    <div className="student-spinner"></div>
                    <p>Loading placement insights...</p>
                </div>
            </StudentLayout>
        );
    }

    const uniquePlacedStudents = new Set();
    let totalOffers = 0;
    companies.forEach((c) => {
        (c.placedStudents || []).forEach((s) => {
            totalOffers += 1;
            if (s.registerNumber !== undefined && s.registerNumber !== null) {
                uniquePlacedStudents.add(String(s.registerNumber));
            }
        });
    });
    const totalPlaced = uniquePlacedStudents.size;

    const parseInterviewTime = (val) => {
        if (!val) return null;
        const s = String(val).trim();
        const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
        if (dmy) {
            const t = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])).getTime();
            return Number.isFinite(t) ? t : null;
        }
        const t = new Date(s).getTime();
        return Number.isFinite(t) ? t : null;
    };

    const visibleCompanies = companies
        .filter((c) => {
            if (typeFilter === "ALL") return true;
            const t = c.recruitmentType || "On Campus";
            return t === typeFilter;
        })
        .sort((a, b) => {
            const ta = parseInterviewTime(a?.interviewDate);
            const tb = parseInterviewTime(b?.interviewDate);
            if (ta === null && tb === null) return String(a?.name || "").localeCompare(String(b?.name || ""));
            if (ta === null) return 1;
            if (tb === null) return -1;
            if (tb !== ta) return tb - ta;
            return String(a?.name || "").localeCompare(String(b?.name || ""));
        });

    const onCampusCount = companies.filter((c) => (c.recruitmentType || "On Campus") === "On Campus").length;
    const offCampusCount = companies.filter((c) => c.recruitmentType === "Off Campus").length;

    return (
        <StudentLayout>
            <div className="sp-sections">
                {/* Summary Section — matches StudentProfile glassmorphic cards */}
                <div className="sp-section">
                    <h3 className="sp-section-title">
                        <FaBuilding className="sp-section-icon" /> Overall Placement Overview
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Companies Visited</span>
                            <span className="sp-perf-value">{companies.length}</span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Students Placed</span>
                            <span className="sp-perf-value" style={{ color: "#059669" }}>{totalPlaced}</span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Total Offers</span>
                            <span className="sp-perf-value" style={{ color: "#2563eb" }}>{totalOffers}</span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">On Campus</span>
                            <span className="sp-perf-value">{onCampusCount}</span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Off Campus</span>
                            <span className="sp-perf-value" style={{ color: "#1d4ed8" }}>{offCampusCount}</span>
                        </div>
                    </div>
                </div>

                {/* Companies Section */}
                <div className="sp-section">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem", paddingBottom: "0.9rem", borderBottom: "1.5px solid #cbd5e1" }}>
                        <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700, color: "#1e293b", display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
                            <FaUserGraduate style={{ color: "#2563eb" }} /> Company-wise Placements ({visibleCompanies.length})
                        </h3>
                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                            {[
                                { value: "ALL", label: "All Companies" },
                                { value: "On Campus", label: "On Campus" },
                                { value: "Off Campus", label: "Off Campus" },
                            ].map((opt) => {
                                const active = typeFilter === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setTypeFilter(opt.value)}
                                        style={{
                                            padding: "0.38rem 0.85rem",
                                            borderRadius: "999px",
                                            border: active ? "1px solid #2563eb" : "1px solid #cbd5e1",
                                            background: active ? "#2563eb" : "#ffffff",
                                            color: active ? "#ffffff" : "#334155",
                                            fontSize: "0.8rem",
                                            fontWeight: 600,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pi-companies-grid">
                        {visibleCompanies.map((company) => (
                            <div
                                key={company._id}
                                className="sp-field"
                                onClick={() => setSelectedCompany(company)}
                                style={{
                                    cursor: "pointer",
                                    flexDirection: "column",
                                    alignItems: "flex-start",
                                    gap: "0.42rem",
                                }}
                            >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem", width: "100%" }}>
                                    <h4 className="pi-company-name" style={{ margin: 0, fontSize: "1.02rem", color: "#1e293b" }}>{company.name}</h4>
                                    {company.recruitmentType === "Off Campus" && (
                                        <span
                                            style={{
                                                fontSize: "0.66rem",
                                                fontWeight: 700,
                                                padding: "0.14rem 0.48rem",
                                                borderRadius: "999px",
                                                background: "#dbeafe",
                                                color: "#1e40af",
                                                border: "1px solid #93c5fd",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            Off Campus
                                        </span>
                                    )}
                                </div>
                                <span style={{ fontSize: "0.84rem", color: "#1e40af", fontWeight: 600 }}>{company.position}</span>

                                {company.ctc && (
                                    <div style={{ fontSize: "0.8rem", color: "#334155", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                                        <FaRupeeSign style={{ fontSize: "0.72rem", color: "#64748b" }} /> {company.ctc} LPA
                                    </div>
                                )}
                                {company.jobLocation && (
                                    <div style={{ fontSize: "0.8rem", color: "#475569", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                                        <FaMapMarkerAlt style={{ fontSize: "0.72rem", color: "#64748b" }} /> {company.jobLocation}
                                    </div>
                                )}
                                {company.interviewDate && (
                                    <div style={{ fontSize: "0.78rem", color: "#64748b", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                                        <FaCalendarAlt style={{ color: "#64748b" }} /> {company.interviewDate}
                                    </div>
                                )}

                                <div
                                    className="pi-placed-badge"
                                    style={
                                        company.placedCount > 0
                                            ? {
                                                  marginTop: "0.3rem",
                                                  background: "#dcfce7",
                                                  color: "#166534",
                                                  border: "1px solid #86efac",
                                              }
                                            : {
                                                  marginTop: "0.3rem",
                                                  background: "#f1f5f9",
                                                  color: "#475569",
                                                  border: "1px solid #cbd5e1",
                                              }
                                    }
                                >
                                    <FaUsers /> {company.placedCount} placed
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Popup Modal */}
            {selectedCompany && (
                <div
                    className="pi-modal-overlay"
                    onClick={() => setSelectedCompany(null)}
                >
                    <div className="pi-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="pi-modal-header">
                            <div>
                                <h3>{selectedCompany.name}</h3>
                                <p>
                                    {selectedCompany.position}
                                    {selectedCompany.interviewDate &&
                                        ` • ${selectedCompany.interviewDate}`}
                                </p>
                            </div>
                            <button
                                className="pi-modal-close"
                                onClick={() => setSelectedCompany(null)}
                            >
                                <FaTimes />
                            </button>
                        </div>

                        {selectedCompany.placedStudents.length > 0 ? (
                            <div className="pi-students-list">
                                {selectedCompany.placedStudents.map((student, idx) => (
                                    <div key={idx} className="pi-student-item">
                                        <div className="pi-student-info">
                                            <span className="pi-student-name">{student.name}</span>
                                            <span className="pi-student-reg">
                                                {student.registerNumber}
                                            </span>
                                        </div>
                                        <span className="pi-student-branch">{student.branch}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="pi-no-students">
                                No students placed in this company yet.
                            </div>
                        )}
                    </div>
                </div>
            )}
        </StudentLayout>
    );
};

export default PlacementInsights;
