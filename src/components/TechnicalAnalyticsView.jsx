import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import {
  FaCode,
  FaGithub,
  FaExternalLinkAlt,
  FaSyncAlt,
  FaPencilAlt,
  FaTrophy,
  FaStar,
  FaCodeBranch,
  FaCheck,
  FaTimes,
  FaClock,
  FaFire,
  FaCalendarCheck,
  FaChartLine,
} from "react-icons/fa";
import ActivityHeatmap from "./ActivityHeatmap";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

const PLATFORMS = [
  { key: "leetcode", label: "LeetCode", icon: FaCode, placeholder: "username or https://leetcode.com/u/username" },
  { key: "github", label: "GitHub", icon: FaGithub, placeholder: "username or https://github.com/username" },
];

const TechnicalAnalyticsView = ({
  apiBase,
  getHeaders,
  initialLinks = {},
  onLinksSaved,
  studentContextKey = "",
  allowEdit = true,
  year = "",
  compactModal = false,
}) => {
  const [activeTab, setActiveTab] = useState("leetcode");
  const [links, setLinks] = useState({
    leetcode: initialLinks?.leetcode || "",
    github: initialLinks?.github || "",
  });
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState(null);

  const [analytics, setAnalytics] = useState({});
  const [loadingTab, setLoadingTab] = useState(false);
  const activeReqRef = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    // Cancel any in-flight request when switching student/batch context
    if (abortRef.current) abortRef.current.abort();
    activeReqRef.current += 1;
    setLinks({
      leetcode: initialLinks?.leetcode || "",
      github: initialLinks?.github || "",
    });
    setAnalytics({});
    setLoadingTab(false);
    setIsEditingLink(false);
    setSaveErr(null);
  }, [studentContextKey, year, initialLinks?.leetcode, initialLinks?.github]);

  useEffect(() => {
    setIsEditingLink(false);
    setDraft(links[activeTab] || "");
    setSaveErr(null);
  }, [activeTab, links]);

  const fetchAnalytics = useCallback(
    async (platform, refresh = false) => {
      if (!links[platform]) {
        setAnalytics((prev) => ({ ...prev, [platform]: null }));
        return;
      }
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++activeReqRef.current;

      setLoadingTab(true);
      try {
        const params = new URLSearchParams();
        if (year) params.set("year", String(year));
        if (refresh) params.set("refresh", "true");
        const qs = params.toString() ? `?${params.toString()}` : "";

        const res = await axios.get(
          `${apiBase}/technical-profiles/${platform}${qs}`,
          { headers: getHeaders(), signal: controller.signal }
        );
        if (reqId !== activeReqRef.current) return;
        setAnalytics((prev) => ({ ...prev, [platform]: res.data }));
      } catch (err) {
        if (axios.isCancel?.(err) || err?.code === "ERR_CANCELED" || err?.name === "CanceledError") return;
        if (reqId !== activeReqRef.current) return;
        setAnalytics((prev) => ({
          ...prev,
          [platform]: {
            platform,
            configured: true,
            liveAnalyticsAvailable: false,
            requestFailed: true,
            profileUrl: links[platform],
            message: err.response?.data?.message || err.response?.data?.error || "Unable to load analytics right now.",
          },
        }));
      } finally {
        if (reqId === activeReqRef.current) {
          setLoadingTab(false);
        }
      }
    },
    [apiBase, getHeaders, links, year]
  );

  useEffect(() => {
    if (links[activeTab] && analytics[activeTab] === undefined) {
      fetchAnalytics(activeTab, false);
    }
  }, [activeTab, links, analytics, fetchAnalytics]);

  const handleSaveLink = async () => {
    setSaving(true);
    setSaveErr(null);
    try {
      const body = { [activeTab]: draft.trim() };
      if (year) body.year = String(year);
      const res = await axios.put(
        `${apiBase}/technical-profiles`,
        body,
        { headers: getHeaders() }
      );
      const updated = res.data?.technicalProfiles || { ...links, [activeTab]: draft.trim() };
      setLinks(updated);
      setAnalytics((prev) => ({ ...prev, [activeTab]: undefined }));
      setIsEditingLink(false);
      if (onLinksSaved) onLinksSaved(updated);
    } catch (err) {
      setSaveErr(
        err.response?.data?.errors?.[activeTab] ||
          err.response?.data?.error ||
          err.response?.data?.message ||
          "Invalid profile link."
      );
    } finally {
      setSaving(false);
    }
  };

  const activeMeta = PLATFORMS.find((p) => p.key === activeTab);
  const activeUrl = links[activeTab];
  const data = analytics[activeTab];

  return (
    <div className="sp-sections">
      {/* Platform Switcher — crisp readable active & inactive tabs on both light modal and page */}
      <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
        {PLATFORMS.map((p) => {
          const Icon = p.icon;
          const active = activeTab === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setActiveTab(p.key)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                height: compactModal ? "38px" : "42px",
                padding: compactModal ? "0 1rem" : "0 1.2rem",
                borderRadius: "8px",
                fontSize: compactModal ? "0.86rem" : "0.92rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.15s ease",
                background: active ? "#2563eb" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                border: active ? "1px solid #2563eb" : "1px solid #cbd5e1",
                boxShadow: active ? "0 2px 8px rgba(37, 99, 235, 0.25)" : "0 1px 2px rgba(15, 23, 42, 0.04)",
              }}
            >
              <Icon />
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Unlinked State */}
      {!activeUrl && allowEdit && (
        <div className="sp-section">
          <h3 className="sp-section-title">
            <activeMeta.icon className="sp-section-icon" /> Link {activeMeta.label} Profile
          </h3>
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={activeMeta.placeholder}
              style={{
                flex: "1 1 260px",
                minWidth: 0,
                padding: "0.65rem 0.9rem",
                borderRadius: "10px",
                border: "1px solid rgba(15, 23, 42, 0.15)",
                background: "rgba(255, 255, 255, 0.9)",
                color: "#1e293b",
                fontSize: "0.9rem",
              }}
            />
            <button
              type="button"
              onClick={handleSaveLink}
              disabled={saving}
              style={{
                height: "42px",
                padding: "0 1.25rem",
                borderRadius: "10px",
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                fontSize: "0.88rem",
                fontWeight: 600,
                cursor: saving ? "not-allowed" : "pointer",
              }}
            >
              {saving ? "Linking..." : "Link Profile"}
            </button>
          </div>
          {saveErr && (
            <p style={{ margin: "0.5rem 0 0", fontSize: "0.82rem", color: "#b91c1c", fontWeight: 600 }}>
              {saveErr}
            </p>
          )}
        </div>
      )}

      {!activeUrl && !allowEdit && (
        <div className="sp-section">
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#64748b" }}>
            No {activeMeta.label} profile linked for this student.
          </p>
        </div>
      )}

      {/* Linked Profile Header (compact in modal mode) */}
      {activeUrl && (
        <div
          className="sp-hero"
          style={{
            marginBottom: 0,
            padding: compactModal ? "0.95rem 1.2rem" : "1.5rem 1.85rem",
            gap: compactModal ? "0.9rem" : "1.5rem",
          }}
        >
          {data?.avatarUrl ? (
            <img
              src={data.avatarUrl}
              alt={data.username || activeMeta.label}
              className="sp-hero-avatar"
              style={{
                width: compactModal ? "46px" : "68px",
                height: compactModal ? "46px" : "68px",
                objectFit: "cover",
              }}
            />
          ) : (
            <div
              className="sp-hero-avatar"
              style={{
                width: compactModal ? "46px" : "68px",
                height: compactModal ? "46px" : "68px",
                fontSize: compactModal ? "1.35rem" : "1.85rem",
              }}
            >
              <activeMeta.icon style={{ color: "#2563eb" }} />
            </div>
          )}

          <div className="sp-hero-info" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
              <div style={{ minWidth: 0 }}>
                <h2 className="sp-hero-name" style={{ fontSize: compactModal ? "1.1rem" : "1.5rem" }}>
                  {data?.displayName || data?.username || activeMeta.label}
                </h2>
                <div className="sp-hero-reg" style={{ padding: 0, fontSize: compactModal ? "0.8rem" : "0.88rem" }}>
                  @{data?.username || activeUrl.split("/").filter(Boolean).pop()}
                  {data?.lastFetchedIST && ` • Synced ${data.lastFetchedIST} IST`}
                  {data?.cooldownActive && data?.nextRefreshIST && ` • Next refresh: ${data.nextRefreshIST} IST`}
                  {data?.stale && " (cached)"}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                    {allowEdit && (
                  <button
                    type="button"
                    title={`Edit ${activeMeta.label} profile`}
                    aria-label={`Edit ${activeMeta.label} profile`}
                    onClick={() => {
                      setDraft(activeUrl);
                      setIsEditingLink((v) => !v);
                      setSaveErr(null);
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      padding: "0.3rem",
                      color: "#475569",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      display: "inline-flex",
                    }}
                  >
                    <FaPencilAlt />
                  </button>
                )}
                <a
                  href={data?.profileUrl || activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    height: "38px",
                    padding: "0 0.9rem",
                    borderRadius: "10px",
                    border: "1px solid rgba(15, 23, 42, 0.14)",
                    background: "rgba(255, 255, 255, 0.85)",
                    color: "#1d4ed8",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  View Profile <FaExternalLinkAlt style={{ fontSize: "0.7rem" }} />
                </a>
                <button
                  type="button"
                  onClick={() => fetchAnalytics(activeTab, true)}
                  disabled={loadingTab}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    height: "38px",
                    padding: "0 0.9rem",
                    borderRadius: "10px",
                    border: "1px solid rgba(15, 23, 42, 0.14)",
                    background: "rgba(255, 255, 255, 0.85)",
                    color: "#334155",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    cursor: loadingTab ? "not-allowed" : "pointer",
                  }}
                >
                  <FaSyncAlt /> {loadingTab ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            {isEditingLink && allowEdit && (
              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(15, 23, 42, 0.08)" }}>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={activeMeta.placeholder}
                  style={{
                    flex: "1 1 220px",
                    minWidth: 0,
                    padding: "0.48rem 0.75rem",
                    borderRadius: "8px",
                    border: "1px solid rgba(15, 23, 42, 0.15)",
                    background: "#ffffff",
                    fontSize: "0.85rem",
                  }}
                />
                <button
                  type="button"
                  onClick={handleSaveLink}
                  disabled={saving}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", height: "36px", padding: "0 0.85rem", borderRadius: "8px", border: "none", background: "#2563eb", color: "#fff", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}
                >
                  <FaCheck /> Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingLink(false);
                    setSaveErr(null);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", height: "36px", padding: "0 0.8rem", borderRadius: "8px", border: "1px solid rgba(15, 23, 42, 0.14)", background: "#fff", color: "#475569", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}
                >
                  <FaTimes /> Cancel
                </button>
                {saveErr && <div style={{ width: "100%", fontSize: "0.8rem", color: "#b91c1c", fontWeight: 600 }}>{saveErr}</div>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading / Unavailable */}
      {activeUrl && loadingTab && (
        <div className="sp-section">
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#475569" }}>Loading {activeMeta.label} analytics...</p>
        </div>
      )}

      {activeUrl && !loadingTab && data && !data.liveAnalyticsAvailable && (
        <div className="sp-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <p style={{ margin: 0, fontSize: "0.88rem", color: data.requestFailed ? "#991b1b" : "#64748b" }}>
            {data.message || `Live ${activeMeta.label} analytics are unavailable right now.`}
          </p>
          {data.requestFailed && (
            <button
              type="button"
              onClick={() => fetchAnalytics(activeTab, true)}
              style={{
                padding: "0.38rem 0.85rem",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#1e293b",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* LEETCODE DETAILED ANALYTICS */}
      {activeUrl && !loadingTab && activeTab === "leetcode" && data?.liveAnalyticsAvailable && (
        <>
          <div className="sp-section">
            <h3 className="sp-section-title">
              <FaCode className="sp-section-icon" /> Problem Solving Overview
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
              {[
                { label: "Total Solved", value: data.totalSolved ?? "—", color: "#2563eb" },
                { label: "Easy", value: data.easySolved ?? "—", color: "#15803d" },
                { label: "Medium", value: data.mediumSolved ?? "—", color: "#b45309" },
                { label: "Hard", value: data.hardSolved ?? "—", color: "#b91c1c" },
                { label: "Global Rank", value: data.globalRanking ? data.globalRanking.toLocaleString() : "N/A", color: "#1e293b" },
              ].map((s) => (
                <div key={s.label} className="sp-perf-card">
                  <span className="sp-perf-label">{s.label}</span>
                  <span className="sp-perf-value" style={{ color: s.color }}>{s.value}</span>
                </div>
              ))}
            </div>
            {data.languages?.length > 0 && (
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "1rem" }}>
                {data.languages.map((l) => (
                  <span
                    key={l.name}
                    style={{
                      fontSize: "0.78rem",
                      padding: "0.25rem 0.65rem",
                      borderRadius: "999px",
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      color: "#1e40af",
                      fontWeight: 600,
                    }}
                  >
                    {l.name}: {l.count}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="sp-section">
            <h3 className="sp-section-title">
              <FaCalendarCheck className="sp-section-icon" /> Submission Activity &amp; Consistency
            </h3>
            {data.consistency && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "1rem", marginBottom: "1.25rem" }}>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Active Days</span>
                  <span className="sp-perf-value">{data.consistency.totalActiveDays}</span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label" style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <FaFire style={{ color: data.consistency.currentStreak > 0 ? "#ea580c" : "#94a3b8" }} /> Current Streak
                  </span>
                  <span
                    className="sp-perf-value"
                    style={{ color: data.consistency.currentStreak > 0 ? "#ea580c" : "#1e293b" }}
                  >
                    {data.consistency.currentStreak}d
                  </span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Longest Streak</span>
                  <span className="sp-perf-value">{data.consistency.longestStreak}d</span>
                </div>
              </div>
            )}

            {data.consistency && (
              <div className="sp-field" style={{ marginBottom: "1.25rem" }}>
                <FaClock className="sp-field-icon" />
                <div>
                  <span className="sp-field-label">Last Accepted Submission (IST)</span>
                  <span className="sp-field-value">
                    {data.consistency.lastAcceptedIST || "No recorded activity"}
                  </span>
                </div>
              </div>
            )}

            <ActivityHeatmap
              dailyActivity={data.dailyActivity || []}
              theme="leetcode"
              unitLabel="submission"
              title="Submission Calendar"
            />
          </div>

          {data.contest && (
            <div className="sp-section">
              <h3 className="sp-section-title">
                <FaChartLine className="sp-section-icon" /> Contest Analytics
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem", marginBottom: "1.25rem" }}>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Rating</span>
                  <span className="sp-perf-value" style={{ color: "#7c3aed" }}>{data.contest.rating ?? "Unranked"}</span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Attended</span>
                  <span className="sp-perf-value">{data.contest.attendedCount ?? 0}</span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Global Rank</span>
                  <span className="sp-perf-value" style={{ fontSize: "1.3rem" }}>
                    {data.contest.globalRanking ? data.contest.globalRanking.toLocaleString() : "—"}
                  </span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Top %</span>
                  <span className="sp-perf-value" style={{ color: "#0d9488" }}>
                    {data.contest.topPercentage ? `${data.contest.topPercentage}%` : "—"}
                  </span>
                </div>
                <div className="sp-perf-card">
                  <span className="sp-perf-label">Highest Rating</span>
                  <span className="sp-perf-value" style={{ color: "#2563eb" }}>{data.contest.highestRating ?? "—"}</span>
                </div>
              </div>

              {data.contest.history?.length > 1 && (
                <div style={{ height: "230px", marginBottom: "1.25rem", padding: "0.85rem", background: "#0d192b", borderRadius: "14px", border: "1px solid #32435c" }}>
                  <Line
                    data={{
                      labels: data.contest.history.map((c) => c.dateIST || c.name),
                      datasets: [
                        {
                          label: "Contest Rating",
                          data: data.contest.history.map((c) => c.rating),
                          borderColor: "#c084fc",
                          backgroundColor: "rgba(192, 132, 252, 0.2)",
                          tension: 0.3,
                          pointRadius: 3.5,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false }, datalabels: { display: false } },
                      scales: {
                        x: { ticks: { color: "#a9b9cc" }, grid: { color: "rgba(148,163,184,0.14)" } },
                        y: { ticks: { color: "#a9b9cc" }, grid: { color: "rgba(148,163,184,0.14)" } },
                      },
                    }}
                  />
                </div>
              )}

              {data.contest.history?.length > 0 && (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
                    <thead>
                      <tr style={{ borderBottom: "1.5px solid #cbd5e1", textAlign: "left", color: "#475569" }}>
                        <th style={{ padding: "0.55rem" }}>Contest</th>
                        <th style={{ padding: "0.55rem" }}>Type</th>
                        <th style={{ padding: "0.55rem" }}>Date</th>
                        <th style={{ padding: "0.55rem" }}>Rank</th>
                        <th style={{ padding: "0.55rem" }}>Solved</th>
                        <th style={{ padding: "0.55rem" }}>Rating</th>
                        <th style={{ padding: "0.55rem" }}>Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...data.contest.history].reverse().slice(0, 8).map((c) => (
                        <tr key={`${c.name}-${c.date}`} style={{ borderBottom: "1px solid #e2e8f0" }}>
                          <td style={{ padding: "0.55rem", fontWeight: 600, color: "#1e293b" }}>{c.name}</td>
                          <td style={{ padding: "0.55rem", color: "#475569" }}>{c.type}</td>
                          <td style={{ padding: "0.55rem", color: "#475569", whiteSpace: "nowrap" }}>{c.dateIST || "—"}</td>
                          <td style={{ padding: "0.55rem", color: "#334155" }}>{c.rank ?? "—"}</td>
                          <td style={{ padding: "0.55rem", color: "#334155" }}>{c.problemsSolved !== null ? `${c.problemsSolved}/${c.totalProblems ?? "?"}` : "—"}</td>
                          <td style={{ padding: "0.55rem", fontWeight: 700, color: "#7c3aed" }}>{c.rating ?? "—"}</td>
                          <td style={{ padding: "0.55rem", fontWeight: 600, color: c.ratingChange > 0 ? "#15803d" : c.ratingChange < 0 ? "#dc2626" : "#64748b" }}>
                            {c.ratingChange === null ? "—" : c.ratingChange > 0 ? `+${c.ratingChange}` : c.ratingChange}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {data.recentAccepted?.length > 0 && (
            <div className="sp-section">
              <h3 className="sp-section-title">
                <FaClock className="sp-section-icon" /> Recent Accepted Submissions
              </h3>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ borderBottom: "1.5px solid #cbd5e1", textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "0.55rem" }}>Problem</th>
                      <th style={{ padding: "0.55rem" }}>Language</th>
                      <th style={{ padding: "0.55rem" }}>Accepted At (IST)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentAccepted.map((sub) => (
                      <tr key={`${sub.id}-${sub.timestamp}`} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "0.55rem" }}>
                          {sub.url ? (
                            <a href={sub.url} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", textDecoration: "none", fontWeight: 600 }}>
                              {sub.title}
                            </a>
                          ) : (
                            sub.title
                          )}
                        </td>
                        <td style={{ padding: "0.55rem", color: "#475569" }}>{sub.lang || "—"}</td>
                        <td style={{ padding: "0.55rem", color: "#475569", whiteSpace: "nowrap" }}>{sub.timestampIST || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.badges?.length > 0 && (
            <div className="sp-section">
              <h3 className="sp-section-title">
                <FaTrophy className="sp-section-icon" /> Badges
              </h3>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                {data.badges.map((b) => (
                  <span
                    key={b.id || b.name}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      padding: "0.35rem 0.75rem",
                      borderRadius: "999px",
                      background: "rgba(254, 243, 199, 0.9)",
                      border: "1px solid rgba(217, 119, 6, 0.25)",
                      color: "#92400e",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                    }}
                  >
                    {b.icon && <img src={b.icon} alt="" style={{ width: "18px", height: "18px" }} />}
                    {b.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* GITHUB DETAILED ANALYTICS */}
      {activeUrl && !loadingTab && activeTab === "github" && data?.liveAnalyticsAvailable && (
        <>
          <div className="sp-section">
            <h3 className="sp-section-title">
              <FaGithub className="sp-section-icon" /> GitHub Overview
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
              {[
                { label: "Repositories", value: data.publicRepos },
                { label: "Followers", value: data.followers },
                { label: "Following", value: data.following },
                { label: "Stars", value: data.starsFetchedRepos, title: "Computed across up to 100 recently updated public repositories" },
                ...(data.contributions?.available
                  ? [{ label: "Contributions", value: data.contributions.totalContributions }]
                  : []),
              ].map((s) => (
                <div key={s.label} className="sp-perf-card" title={s.title || undefined}>
                  <span className="sp-perf-label">{s.label}</span>
                  <span className="sp-perf-value">{s.value}</span>
                </div>
              ))}
            </div>
            <div className="sp-field" style={{ marginTop: "1rem" }}>
              <FaClock className="sp-field-icon" />
              <div>
                <span className="sp-field-label">Last Public Push</span>
                <span className="sp-field-value">
                  {data.lastPublicPushIST || "No recent push event"}
                </span>
              </div>
            </div>
            <p style={{ margin: "0.6rem 0 0", fontSize: "0.76rem", color: "#64748b" }}>{data.note}</p>
          </div>

          <div className="sp-section">
            <h3 className="sp-section-title">
              <FaCalendarCheck className="sp-section-icon" /> Contribution Activity
            </h3>
            {data.contributions?.available ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem", marginBottom: "1.25rem" }}>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Active Days</span>
                    <span className="sp-perf-value">{data.contributions.consistency?.totalActiveDays ?? 0}</span>
                  </div>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Current Streak</span>
                    <span className="sp-perf-value" style={{ color: (data.contributions.consistency?.currentStreak ?? 0) > 0 ? "#15803d" : "#1e293b" }}>
                      {data.contributions.consistency?.currentStreak ?? 0}d
                    </span>
                  </div>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Longest Streak</span>
                    <span className="sp-perf-value">{data.contributions.consistency?.longestStreak ?? 0}d</span>
                  </div>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Commits</span>
                    <span className="sp-perf-value">{data.contributions.commitContributions ?? "—"}</span>
                  </div>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Pull Requests</span>
                    <span className="sp-perf-value">{data.contributions.pullRequestContributions ?? "—"}</span>
                  </div>
                  <div className="sp-perf-card">
                    <span className="sp-perf-label">Issues</span>
                    <span className="sp-perf-value">{data.contributions.issueContributions ?? "—"}</span>
                  </div>
                </div>
                {data.contributions.consistency?.mostRecentActivityDate && (
                  <div className="sp-field" style={{ marginBottom: "1rem" }}>
                    <FaClock className="sp-field-icon" />
                    <div>
                      <span className="sp-field-label">Last Observed Contribution Date</span>
                      <span className="sp-field-value">
                        {data.contributions.consistency.mostRecentActivityDate}
                      </span>
                    </div>
                  </div>
                )}
                <ActivityHeatmap
                  dailyActivity={data.contributions.dailyActivity || []}
                  theme="github"
                  unitLabel="contribution"
                  title="Contribution Calendar"
                />
              </>
            ) : (
              <p style={{ margin: 0, fontSize: "0.86rem", color: "#64748b" }}>
                Contribution activity is currently unavailable.
              </p>
            )}
          </div>

          {data.topLanguages?.length > 0 && (
            <div className="sp-section">
              <h3 className="sp-section-title">Public Repository Language Distribution</h3>
              <div style={{ height: "220px", padding: "0.85rem", background: "#ffffff", borderRadius: "14px", border: "1px solid #cbd5e1", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)" }}>
                <Bar
                  data={{
                    labels: data.topLanguages.map((l) => l.name),
                    datasets: [
                      {
                        label: "Repositories",
                        data: data.topLanguages.map((l) => l.count),
                        backgroundColor: "#18783C",
                        borderColor: "#14532D",
                        borderWidth: 1,
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, datalabels: { display: false } },
                    scales: {
                      x: { ticks: { color: "#334155", font: { weight: 600 } }, grid: { color: "rgba(148,163,184,0.2)" } },
                      y: { beginAtZero: true, ticks: { stepSize: 1, color: "#475569" }, grid: { color: "rgba(148,163,184,0.25)" } },
                    },
                  }}
                />
              </div>
            </div>
          )}

          {data.recentRepos?.length > 0 && (
            <div className="sp-section">
              <h3 className="sp-section-title">Public Repositories</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.85rem" }}>
                {data.recentRepos.map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sp-field"
                    style={{
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: "0.35rem",
                      textDecoration: "none",
                      color: "#1e293b",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "#1d4ed8" }}>{repo.name}</div>
                    {repo.description && (
                      <div style={{ fontSize: "0.78rem", color: "#64748b" }}>{repo.description}</div>
                    )}
                    <div style={{ display: "flex", gap: "0.8rem", fontSize: "0.76rem", color: "#475569", marginTop: "0.2rem", flexWrap: "wrap" }}>
                      {repo.language && <span>{repo.language}</span>}
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                        <FaStar style={{ color: "#eab308" }} /> {repo.stars}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                        <FaCodeBranch /> {repo.forks}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {data.recentEvents?.length > 0 && (
            <div className="sp-section">
              <h3 className="sp-section-title">Recent Public Activity</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                {data.recentEvents.slice(0, 8).map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontSize: "0.84rem",
                      padding: "0.55rem 0",
                      borderBottom: "1px solid #e2e8f0",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ color: "#1e293b" }}>
                      <strong>{ev.type.replace(/Event$/, "")}</strong>{" "}
                      {ev.repoUrl ? (
                        <a href={ev.repoUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", textDecoration: "none", fontWeight: 600 }}>
                          {ev.repo}
                        </a>
                      ) : (
                        ev.repo
                      )}
                    </span>
                    <span style={{ color: "#64748b", fontSize: "0.78rem" }}>{ev.createdAtIST || "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TechnicalAnalyticsView;
