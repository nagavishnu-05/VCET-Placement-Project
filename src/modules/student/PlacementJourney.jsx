import React, { useEffect, useState } from "react";
import axios from "axios";
import { Doughnut, Bar } from "react-chartjs-2";
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    BarElement,
} from "chart.js";
import StudentLayout from "./StudentLayout";
import {
    FaCheckCircle,
    FaTimesCircle,
    FaClock,
    FaCalendarAlt,
    FaTrophy,
    FaChartPie,
    FaBuilding,
    FaTimes,
    FaChartBar,
} from "react-icons/fa";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

import { API_BASE_URL } from "../../config/api";

const API_BASE = `${API_BASE_URL}/api/student-portal`;

const PlacementJourney = () => {
    const [progress, setProgress] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showStats, setShowStats] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [showConfetti, setShowConfetti] = useState(false);

    const confettiPieces = React.useMemo(() => {
        const palette = ["#fbbf24", "#fde68a", "#ffffff", "#60a5fa", "#34d399", "#f59e0b"];
        return Array.from({ length: 42 }, (_, i) => ({
            id: i,
            left: `${(i * 29 + 3) % 98}%`,
            width: `${7 + (i % 4) * 2}px`,
            height: `${9 + (i % 3) * 3}px`,
            bg: palette[i % palette.length],
            dur: `${2.7 + (i % 6) * 0.18}s`,
            delay: `${(i % 7) * 0.08}s`,
            drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 14)}px`,
            rot: `${380 + (i % 4) * 140}deg`,
        }));
    }, []);

    useEffect(() => {
        if (loading || !progress?.finalSelectedCompany) return;
        const token = localStorage.getItem("studentToken");
        if (!token) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

        // Key per login session JWT so a new login replays confetti, while navigation in the same session does not
        const sessionKey = `vcet_confetti_${token.slice(-16)}`;
        if (sessionStorage.getItem(sessionKey) === "done") return;

        setShowConfetti(true);
        const timer = setTimeout(() => {
            sessionStorage.setItem(sessionKey, "done");
            setShowConfetti(false);
        }, 3800);

        return () => clearTimeout(timer);
    }, [loading, progress?.finalSelectedCompany]);

    useEffect(() => {
        const fetchData = async () => {
            const token = localStorage.getItem("studentToken");
            if (!token) return;
            try {
                const res = await axios.get(`${API_BASE}/progress`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setProgress(res.data);
            } catch (err) {
                console.error("Journey fetch error:", err);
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
                    <p>Loading your journey...</p>
                </div>
            </StudentLayout>
        );
    }

    const summary = progress?.summary || {};
    const companies = progress?.progress || [];

    // Helper to determine accurate status without mislabeling in-progress records as Rejected
    const getStatusInfo = (item) => {
        if (item.isFinalSelected) {
            return { text: "Selected Offer", class: "status-selected", color: "#059669" };
        }
        if (item.isOfferReceived || item.finalResult === true || item.finalStatus === "Offer Received" || item.finalStatus === "Cleared All Rounds") {
            return { text: "Offer Received", class: "status-selected", color: "#0d9488" };
        }

        const rounds = item.rounds || {};
        const roundValues = Object.values(rounds);
        const hasRejection = roundValues.some((v) => v === false);

        if (hasRejection) {
            return { text: "Rejected", class: "status-rejected", color: "#dc2626" };
        }
        return { text: "In Progress", class: "status-pending", color: "#d97706" };
    };

    // Doughnut chart data
    const doughnutData = {
        labels: ["Selected Offer", "Other Offers", "Not Selected / In Progress"],
        datasets: [
            {
                data: [summary.selectedCount || 0, summary.clearedCount || 0, summary.pendingCount || 0],
                backgroundColor: ["#34d399", "#a78bfa", "#f87171"],
                borderColor: ["#059669", "#7c3aed", "#dc2626"],
                borderWidth: 2,
                hoverOffset: 8,
            },
        ],
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: "bottom",
                labels: { color: "#334155", font: { size: 13, weight: "600" }, padding: 18 },
            },
            datalabels: {
                display: (ctx) => Number(ctx.dataset.data[ctx.dataIndex] || 0) > 0,
                color: "#ffffff",
                font: { weight: "bold", size: 13 },
            },
        },
        cutout: "65%",
    };

    // Bar chart — rounds cleared per company
    const barData = {
        labels: companies.map((c) => c.companyName?.substring(0, 15) || "—"),
        datasets: [
            {
                label: "Rounds Cleared",
                data: companies.map((c) => {
                    const rounds = c.rounds || {};
                    return Object.values(rounds).filter((v) => v === true).length;
                }),
                backgroundColor: "rgba(37, 99, 235, 0.78)",
                borderColor: "#2563eb",
                borderWidth: 1,
                borderRadius: 6,
            },
            {
                label: "Total Rounds",
                data: companies.map((c) => c.totalRounds || 0),
                backgroundColor: "rgba(148, 163, 184, 0.45)",
                borderColor: "#64748b",
                borderWidth: 1,
                borderRadius: 6,
            },
        ],
    };

    const barOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: { color: "#334155", font: { size: 12, weight: "600" } },
            },
            datalabels: {
                display: (ctx) => Number(ctx.dataset.data[ctx.dataIndex] || 0) > 0,
                color: "#182334",
                anchor: "end",
                align: "top",
                offset: -2,
                font: { weight: "bold", size: 11 },
                formatter: (v) => (v > 0 ? v : ""),
            },
        },
        scales: {
            x: {
                ticks: { color: "#475569", font: { size: 11 } },
                grid: { color: "rgba(15, 23, 42, 0.06)" },
            },
            y: {
                beginAtZero: true,
                ticks: { color: "#475569", stepSize: 1 },
                grid: { color: "rgba(15, 23, 42, 0.06)" },
            },
        },
    };

    return (
        <StudentLayout>
            {/* Original Selected Company Trophy Banner (restored from git HEAD + CTC/Location/Type) */}
            {progress?.finalSelectedCompany && (
                <div className="sj-banner">
                    {showConfetti && (
                        <div className="sj-confetti-layer" aria-hidden="true">
                            {confettiPieces.map((p) => (
                                <span
                                    key={p.id}
                                    className="sj-confetti-piece"
                                    style={{
                                        left: p.left,
                                        width: p.width,
                                        height: p.height,
                                        backgroundColor: p.bg,
                                        "--cf-dur": p.dur,
                                        "--cf-delay": p.delay,
                                        "--cf-drift": p.drift,
                                        "--cf-rot": p.rot,
                                    }}
                                />
                            ))}
                        </div>
                    )}
                    <FaTrophy className="sj-banner-icon" />
                    <div className="sj-banner-content">
                        <span className="sj-congrats-badge">Congratulations</span>
                        <h3>Placed at {progress.finalSelectedCompany.companyName}</h3>
                        <p>
                            {progress.finalSelectedCompany.position}
                            {progress.finalSelectedCompany.role ? ` — ${progress.finalSelectedCompany.role}` : ""}
                            {progress.finalSelectedCompany.ctc ? ` • ${progress.finalSelectedCompany.ctc} LPA` : ""}
                            {progress.finalSelectedCompany.jobLocation ? ` • ${progress.finalSelectedCompany.jobLocation}` : ""}
                            {progress.finalSelectedCompany.recruitmentType === "Off Campus" ? " • Off Campus" : ""}
                        </p>
                    </div>
                </div>
            )}

            <div className="sp-sections">
                {/* Compact Placement Summary */}
                <div className="sp-section">
                    <h3 className="sp-section-title">
                        <FaChartBar className="sp-section-icon" /> Placement Summary
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem" }}>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Companies Associated</span>
                            <span className="sp-perf-value">{summary.totalCompanies || companies.length}</span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Offers Received</span>
                            <span className="sp-perf-value" style={{ color: "#059669" }}>
                                {typeof summary.totalOffers === "number" ? summary.totalOffers : 0}
                            </span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Placement Status</span>
                            <span className="sp-perf-value" style={{ fontSize: "1.15rem", color: progress?.finalSelectedCompany ? "#059669" : (summary.totalOffers || 0) > 0 ? "#0d9488" : "#475569" }}>
                                {progress?.finalSelectedCompany
                                    ? "Placed"
                                    : (summary.totalOffers || 0) > 0
                                    ? "Offer Received"
                                    : "In Progress"}
                            </span>
                        </div>
                        <div className="sp-perf-card">
                            <span className="sp-perf-label">Selected Offer</span>
                            <span className="sp-perf-value" style={{ fontSize: "1rem", color: "#1e293b" }}>
                                {progress?.finalSelectedCompany?.companyName || "None Selected"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Companies List */}
                <div className="sp-section">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.9rem', borderBottom: '1.5px solid #cbd5e1' }}>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                            <FaBuilding style={{ color: '#2563eb' }} />
                            Company Placement Journey ({companies.length})
                        </h3>
                        <button
                            type="button"
                            className="sj-stats-btn"
                            style={{ padding: "0.5rem 1rem", fontSize: "0.84rem", textTransform: "none", letterSpacing: 0, borderRadius: "10px" }}
                            onClick={() => setShowStats(true)}
                        >
                            <FaChartBar /> View Charts
                        </button>
                    </div>
                    {companies.length > 0 ? (
                        <div className="sj-companies-grid">
                            {companies.map((item, idx) => {
                                const statusInfo = getStatusInfo(item);
                                return (
                                    <div
                                        key={item.recordId || idx}
                                        className={`sj-company-card ${item.isFinalSelected ? "final-selected" : ""}`}
                                        onClick={() => setSelectedCompany(item)}
                                        style={{ cursor: 'pointer', padding: '1.2rem' }}
                                    >
                                        <div className="sj-company-header-row">
                                            <h4 className="sj-company-name">{item.companyName}</h4>
                                            {item.recruitmentType === "Off Campus" && (
                                                <span
                                                    style={{
                                                        fontSize: "0.68rem",
                                                        fontWeight: 700,
                                                        padding: "0.14rem 0.5rem",
                                                        borderRadius: "999px",
                                                        background: "#dbeafe",
                                                        color: "#1e40af",
                                                        whiteSpace: "nowrap",
                                                    }}
                                                >
                                                    Off Campus
                                                </span>
                                            )}
                                        </div>
                                        <span className="sj-company-pos">
                                            {item.roleTitle || item.position}
                                            {item.ctc ? ` • ${item.ctc} LPA` : ""}
                                            {item.role && ` — ${item.role}`}
                                        </span>
                                        {item.jobLocation && (
                                            <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                                                Location: {item.jobLocation}
                                            </div>
                                        )}

                                        {item.interviewDate && (
                                            <div className="sj-company-date">
                                                <FaCalendarAlt /> {item.interviewDate}
                                            </div>
                                        )}

                                        <div className="sj-card-status-text" style={{ color: statusInfo.color, fontSize: "0.82rem", marginTop: "0.25rem" }}>
                                            {statusInfo.text}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="sj-empty-state" style={{ color: "#64748b" }}>
                            <FaBuilding className="sj-empty-icon" />
                            <p>No placement activity recorded yet.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Stats Popup Modal */}
            {showStats && (
                <div className="sj-stats-overlay" onClick={() => setShowStats(false)}>
                    <div className="sj-stats-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="sj-stats-modal-header">
                            <h3 style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem", color: "#182334", margin: 0 }}>
                                <FaChartBar style={{ color: "#2563eb" }} /> Placement Statistics
                            </h3>
                            <button className="sj-stats-close" onClick={() => setShowStats(false)} aria-label="Close">
                                <FaTimes />
                            </button>
                        </div>
                        <div className="sj-modal-body">
                            <div className="sj-stats-grid">
                                <div className="sj-stat-item blue">
                                    <span className="sj-stat-num">{summary.totalCompanies || 0}</span>
                                    <span className="sj-stat-label">Total Companies</span>
                                </div>
                                <div className="sj-stat-item green">
                                    <span className="sj-stat-num">{summary.selectedCount || 0}</span>
                                    <span className="sj-stat-label">Selected</span>
                                </div>
                                <div className="sj-stat-item purple">
                                    <span className="sj-stat-num">{summary.clearedCount || 0}</span>
                                    <span className="sj-stat-label">Cleared All</span>
                                </div>
                                <div className="sj-stat-item yellow">
                                    <span className="sj-stat-num">{summary.pendingCount || 0}</span>
                                    <span className="sj-stat-label">Rejected</span>
                                </div>
                            </div>

                            <div className="sj-charts-row" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                                <div className="sj-chart-card">
                                    <h3><FaChartPie /> Placement Summary</h3>
                                    <div className="sj-chart-wrapper">
                                        {summary.totalCompanies > 0 ? (
                                            <Doughnut data={doughnutData} options={doughnutOptions} />
                                        ) : (
                                            <p className="sj-empty">No data yet</p>
                                        )}
                                    </div>
                                </div>

                                <div className="sj-chart-card">
                                    <h3><FaBuilding /> Rounds Progress</h3>
                                    <div className="sj-chart-wrapper bar">
                                        {companies.length > 0 ? (
                                            <Bar data={barData} options={barOptions} />
                                        ) : (
                                            <p className="sj-empty">No data yet</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* Rounds Detail Modal */}
            {selectedCompany && (
                <div className="sj-stats-overlay" onClick={() => setSelectedCompany(null)}>
                    <div className="sj-rounds-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="sj-stats-modal-header">
                            <div>
                                <h3 style={{ fontSize: '1.3rem', color: '#182334' }}>{selectedCompany.companyName}</h3>
                                <p style={{ color: '#2563eb', fontSize: '0.9rem', marginTop: '0.2rem', marginBottom: 0, fontWeight: 500 }}>
                                    {selectedCompany.position} {selectedCompany.role && ` — ${selectedCompany.role}`}
                                </p>
                            </div>
                            <button className="sj-stats-close" onClick={() => setSelectedCompany(null)} aria-label="Close">
                                <FaTimes />
                            </button>
                        </div>

                        <div className="sj-modal-body">
                            <div className="sj-detail-info">
                                <div className="sj-detail-item">
                                    <span className="sj-detail-label">Interview Date</span>
                                    <span className="sj-detail-value">{selectedCompany.interviewDate || "Not Specified"}</span>
                                </div>
                                <div className="sj-detail-item">
                                    <span className="sj-detail-label">CTC</span>
                                    <span className="sj-detail-value">{selectedCompany.ctc ? `${selectedCompany.ctc} LPA` : "Not Specified"}</span>
                                </div>
                                <div className="sj-detail-item">
                                    <span className="sj-detail-label">Location</span>
                                    <span className="sj-detail-value">{selectedCompany.jobLocation || "Not Specified"}</span>
                                </div>
                                <div className="sj-detail-item">
                                    <span className="sj-detail-label">Type</span>
                                    <span className="sj-detail-value">{selectedCompany.recruitmentType || "On Campus"}</span>
                                </div>
                                <div className="sj-detail-item">
                                    <span className="sj-detail-label">Current Status</span>
                                    <span className={`sj-status-badge ${getStatusInfo(selectedCompany).class}`}>
                                        {getStatusInfo(selectedCompany).text}
                                    </span>
                                </div>
                            </div>

                            <div className="sj-rounds-section" style={{ marginTop: '0.5rem' }}>
                                <h4 style={{ color: '#182334', marginBottom: '0.85rem', marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
                                    <FaCheckCircle style={{ color: '#059669' }} /> Round-wise Progress
                                </h4>
                                <div className="sj-rounds-detailed-grid">
                                    {selectedCompany.totalRounds &&
                                        Array.from({ length: selectedCompany.totalRounds }, (_, i) => {
                                            const roundKey = `round${i + 1}`;
                                            const status = selectedCompany.rounds[roundKey];
                                            let cls = "pending";
                                            let label = "Pending";
                                            let icon = <FaClock />;

                                            if (status === true) {
                                                cls = "selected";
                                                label = "Cleared";
                                                icon = <FaCheckCircle />;
                                            } else if (status === false) {
                                                cls = "rejected";
                                                label = "Rejected";
                                                icon = <FaTimesCircle />;
                                            }

                                            return (
                                                <div key={i} className={`sj-detailed-round-card ${cls}`}>
                                                    <div className="sj-round-number">Round {i + 1}</div>
                                                    <div className={`sj-round-status-badge ${cls}`}>
                                                        {icon} {label}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </StudentLayout>
    );
};

export default PlacementJourney;
