import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  FaCode,
  FaGithub,
  FaExternalLinkAlt,
  FaSyncAlt,
  FaSave,
  FaStar,
  FaTrophy,
  FaExclamationCircle,
} from "react-icons/fa";

const PLATFORMS = [
  { key: "leetcode", label: "LeetCode", icon: FaCode, placeholder: "username or https://leetcode.com/u/username" },
  { key: "github", label: "GitHub", icon: FaGithub, placeholder: "username or https://github.com/username" },
];

const TechnicalProfilesSection = ({
  apiBase,
  getHeaders,
  initialLinks = {},
  onLinksSaved,
  compact = false,
  year = "",
}) => {
  const [activeTab, setActiveTab] = useState("leetcode");
  const [links, setLinks] = useState({
    leetcode: initialLinks?.leetcode || "",
    github: initialLinks?.github || "",
  });
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);
  const [saveErr, setSaveErr] = useState(null);

  const [analytics, setAnalytics] = useState({});
  const [loadingTab, setLoadingTab] = useState(false);

  useEffect(() => {
    const next = {
      leetcode: initialLinks?.leetcode || "",
      github: initialLinks?.github || "",
    };
    setLinks(next);
    setDraft(next[activeTab] || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLinks?.leetcode, initialLinks?.github]);

  useEffect(() => {
    setDraft(links[activeTab] || "");
    setSaveMsg(null);
    setSaveErr(null);
  }, [activeTab, links]);

  const fetchAnalytics = useCallback(
    async (platform, refresh = false) => {
      if (!links[platform]) {
        setAnalytics((prev) => ({ ...prev, [platform]: null }));
        return;
      }
      setLoadingTab(true);
      try {
        const params = new URLSearchParams();
        if (year) params.set("year", String(year));
        if (refresh) params.set("refresh", "true");
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await axios.get(
          `${apiBase}/technical-profiles/${platform}${qs}`,
          { headers: getHeaders() }
        );
        setAnalytics((prev) => ({ ...prev, [platform]: res.data }));
      } catch (err) {
        setAnalytics((prev) => ({
          ...prev,
          [platform]: {
            platform,
            configured: true,
            liveAnalyticsAvailable: false,
            profileUrl: links[platform],
            message: err.response?.data?.message || err.response?.data?.error || "Unable to load analytics right now.",
          },
        }));
      } finally {
        setLoadingTab(false);
      }
    },
    [apiBase, getHeaders, links, year]
  );

  useEffect(() => {
    if (links[activeTab] && analytics[activeTab] === undefined) {
      fetchAnalytics(activeTab, false);
    }
  }, [activeTab, links, analytics, fetchAnalytics]);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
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
      setSaveMsg("Saved");
      if (onLinksSaved) onLinksSaved(updated);
    } catch (err) {
      const fieldErr = err.response?.data?.errors?.[activeTab];
      setSaveErr(fieldErr || err.response?.data?.error || err.response?.data?.message || "Failed to save link.");
    } finally {
      setSaving(false);
    }
  };

  const activeMeta = PLATFORMS.find((p) => p.key === activeTab);
  const activeUrl = links[activeTab];
  const data = analytics[activeTab];

  return (
    <div
      style={{
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        padding: compact ? "0.75rem" : "0.9rem",
      }}
    >
      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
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
                gap: "0.4rem",
                padding: compact ? "0.35rem 0.65rem" : "0.42rem 0.8rem",
                borderRadius: "8px",
                border: active ? "1px solid #2563eb" : "1px solid #cbd5e1",
                background: active ? "#2563eb" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                fontSize: compact ? "0.78rem" : "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Icon style={{ fontSize: "0.85rem" }} />
              {p.label}
              {links[p.key] && (
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "999px",
                    background: active ? "#bbf7d0" : "#16a34a",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.65rem" }}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={activeMeta.placeholder}
          aria-label={`${activeMeta.label} profile username or URL`}
          style={{
            flex: "1 1 200px",
            minWidth: 0,
            padding: "0.42rem 0.65rem",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#0f172a",
            fontSize: "0.8rem",
          }}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            padding: "0.42rem 0.75rem",
            borderRadius: "8px",
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            fontSize: "0.78rem",
            fontWeight: 600,
            cursor: saving ? "not-allowed" : "pointer",
          }}
        >
          <FaSave /> {saving ? "Saving..." : "Save"}
        </button>
        {activeUrl && (
          <>
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                padding: "0.4rem 0.65rem",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#1e40af",
                fontSize: "0.78rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Open <FaExternalLinkAlt style={{ fontSize: "0.66rem" }} />
            </a>
            <button
              type="button"
              onClick={() => fetchAnalytics(activeTab, true)}
              disabled={loadingTab}
              title="Refresh analytics"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                padding: "0.4rem 0.6rem",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: loadingTab ? "not-allowed" : "pointer",
              }}
            >
              <FaSyncAlt /> {loadingTab ? "..." : "Refresh"}
            </button>
          </>
        )}
      </div>

      {saveMsg && (
        <div style={{ fontSize: "0.76rem", color: "#15803d", fontWeight: 600, marginBottom: "0.4rem" }}>
          {activeMeta.label} profile saved.
        </div>
      )}
      {saveErr && (
        <div style={{ fontSize: "0.76rem", color: "#b91c1c", fontWeight: 600, marginBottom: "0.4rem" }}>
          {saveErr}
        </div>
      )}

      {!activeUrl ? (
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.78rem", color: "#64748b" }}>
          Not linked. Enter a {activeMeta.label} username or URL above.
        </p>
      ) : loadingTab ? (
        <p style={{ margin: "0.3rem 0", fontSize: "0.78rem", color: "#475569" }}>
          Loading {activeMeta.label} statistics...
        </p>
      ) : data?.liveAnalyticsAvailable && activeTab === "leetcode" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(88px, 1fr))", gap: "0.45rem" }}>
            {[
              { label: "Total", value: data.totalSolved ?? "—", color: "#1d4ed8" },
              { label: "Easy", value: data.easySolved ?? "—", color: "#15803d" },
              { label: "Medium", value: data.mediumSolved ?? "—", color: "#b45309" },
              { label: "Hard", value: data.hardSolved ?? "—", color: "#b91c1c" },
              ...(data.contest?.rating ? [{ label: "Rating", value: data.contest.rating, color: "#7c3aed" }] : []),
            ].map((stat) => (
              <div key={stat.label} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.45rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", color: "#64748b" }}>{stat.label}</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 700, color: stat.color }}>{stat.value}</div>
              </div>
            ))}
          </div>
          {data.badges?.length > 0 && (
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
              <FaTrophy style={{ color: "#d97706", fontSize: "0.75rem" }} />
              {data.badges.slice(0, 5).map((b) => (
                <span key={b.id || b.name} style={{ fontSize: "0.7rem", padding: "0.14rem 0.45rem", borderRadius: "999px", background: "#fef3c7", color: "#92400e", fontWeight: 600 }}>
                  {b.name}
                </span>
              ))}
            </div>
          )}
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>
            {data.consistency?.lastAcceptedIST ? `Last Accepted: ${data.consistency.lastAcceptedIST} IST • ` : ""}
            Synced {data.lastFetchedIST || ""} IST
          </div>
        </div>
      ) : data?.liveAnalyticsAvailable && activeTab === "github" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(88px, 1fr))", gap: "0.45rem" }}>
            {[
              { label: "Repos", value: data.publicRepos },
              { label: "Followers", value: data.followers },
              { label: "Stars", value: data.starsFetchedRepos },
              ...(data.contributions?.available ? [{ label: "Contrib (1Y)", value: data.contributions.totalContributions }] : []),
            ].map((stat) => (
              <div key={stat.label} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.45rem", textAlign: "center" }}>
                <div style={{ fontSize: "0.68rem", color: "#64748b" }}>{stat.label}</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f172a" }}>{stat.value}</div>
              </div>
            ))}
          </div>
          {data.topLanguages?.length > 0 && (
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {data.topLanguages.slice(0, 5).map((lang) => (
                <span key={lang.name} style={{ fontSize: "0.7rem", padding: "0.14rem 0.45rem", borderRadius: "999px", background: "#eff6ff", color: "#1e40af", fontWeight: 600 }}>
                  {lang.name} ({lang.count})
                </span>
              ))}
            </div>
          )}
          <div style={{ fontSize: "0.7rem", color: "#64748b" }}>
            {data.lastPublicPushIST ? `Last Push: ${data.lastPublicPushIST} IST • ` : ""}
            Synced {data.lastFetchedIST || ""} IST
            {data.starsFetchedRepos > 0 && (
              <>
                {" "}
                <FaStar style={{ color: "#eab308", verticalAlign: "middle" }} />
              </>
            )}
          </div>
        </div>
      ) : data ? (
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.65rem", borderRadius: "8px", background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: "0.76rem" }}>
          <FaExclamationCircle style={{ flexShrink: 0 }} />
          <span>{data.message || `Live ${activeMeta.label} analytics unavailable.`}</span>
        </div>
      ) : null}
    </div>
  );
};

export default TechnicalProfilesSection;
