import React, { useRef, useState } from "react";
import { Bar } from "react-chartjs-2";
import { FaArrowLeft, FaFilePdf } from "react-icons/fa";
import { exportCompanyAnalyticsPdf } from "./exportAnalyticsPdf";

const CompanyAnalyticsView = ({
  selectedAnalyticsCompany,
  setShowCompanyAnalytics,
  companyRoundStats,
}) => {
  const analyticsRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);

  const stats = companyRoundStats[selectedAnalyticsCompany._id] || {
    rounds: {},
    totalStudents: 0,
  };
  const totalRounds = selectedAnalyticsCompany.rounds || 0;
  const totalStudents = stats.totalStudents || 0;
  const finalSelections = stats?.rounds?.[totalRounds]?.selected || 0;
  const finalSelectionRate =
    totalStudents > 0 ? `${((finalSelections / totalStudents) * 100).toFixed(1)}%` : "—";

  const companyFileName = `${selectedAnalyticsCompany.name.replace(
    /[^a-z0-9]+/gi,
    "-"
  )}-Analytics.pdf`;

  const roundLabels = Array.from({ length: totalRounds }, (_, i) => `Round ${i + 1}`);
  const attendedData = Array.from(
    { length: totalRounds },
    (_, i) => stats?.rounds?.[i + 1]?.attended || 0
  );
  const selectedData = Array.from(
    { length: totalRounds },
    (_, i) => stats?.rounds?.[i + 1]?.selected || 0
  );
  const rejectedData = attendedData.map((att, i) => Math.max(0, att - selectedData[i]));

  const successRates = Array.from({ length: totalRounds }, (_, i) => {
    const attended = stats?.rounds?.[i + 1]?.attended || 0;
    const selected = stats?.rounds?.[i + 1]?.selected || 0;
    if (attended <= 0) return null;
    return Number(((selected / attended) * 100).toFixed(1));
  });

  return (
    <div
      className="analytics-container"
      ref={analyticsRef}
      style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "0.25rem 0" }}
    >
      {/* Compact Header (Company Name displayed once) */}
      <div
        className="analytics-card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          padding: "1rem 1.25rem",
          margin: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", minWidth: 0, flex: 1 }}>
          <button
            type="button"
            className="back-arrow-btn"
            onClick={() => setShowCompanyAnalytics(false)}
            title="Back to Companies"
            aria-label="Back to Companies"
            style={{ flexShrink: 0, marginTop: "2px" }}
          >
            <FaArrowLeft />
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: "1.25rem",
                  fontWeight: 800,
                  color: "#182334",
                  lineHeight: 1.25,
                  wordBreak: "break-word",
                }}
              >
                {selectedAnalyticsCompany.name.toUpperCase()}
              </h2>
              {selectedAnalyticsCompany.recruitmentType === "Off Campus" && (
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    padding: "0.14rem 0.5rem",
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
            <div
              style={{
                fontSize: "0.85rem",
                color: "#475569",
                marginTop: "0.2rem",
                display: "flex",
                flexWrap: "wrap",
                gap: "0.35rem 0.85rem",
                wordBreak: "break-word",
              }}
            >
              {selectedAnalyticsCompany.position && (
                <span>
                  <strong style={{ color: "#1e293b" }}>Position:</strong>{" "}
                  {selectedAnalyticsCompany.position}
                </span>
              )}
              {selectedAnalyticsCompany.interviewDate && (
                <span>
                  <strong style={{ color: "#1e293b" }}>Date:</strong>{" "}
                  {selectedAnalyticsCompany.interviewDate}
                </span>
              )}
              {selectedAnalyticsCompany.ctc && (
                <span>
                  <strong style={{ color: "#1e293b" }}>CTC:</strong>{" "}
                  {selectedAnalyticsCompany.ctc} LPA
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="analytics-pdf-btn"
          disabled={isExporting}
          onClick={async () => {
            setIsExporting(true);
            try {
              const selectedYear = localStorage.getItem("selectedYear");
              const batchLabel =
                selectedYear && /^\d{4}$/.test(selectedYear)
                  ? `${Number(selectedYear) - 4}–${selectedYear}`
                  : "";
              await exportCompanyAnalyticsPdf({
                company: selectedAnalyticsCompany,
                stats,
                batchLabel,
                chartContainerEl: analyticsRef.current,
                fileName: companyFileName,
              });
            } finally {
              setIsExporting(false);
            }
          }}
          style={{ flexShrink: 0 }}
        >
          <FaFilePdf /> {isExporting ? "Preparing PDF..." : "Download PDF"}
        </button>
      </div>

      {/* Compact Summary Cards at Top */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {[
          { label: "Total Students", value: totalStudents },
          { label: "Total Rounds", value: totalRounds },
          { label: "Final Selections", value: finalSelections, color: "#059669" },
          { label: "Selection Rate", value: finalSelectionRate, color: "#2563eb" },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "12px",
              padding: "0.8rem 0.9rem",
              textAlign: "center",
              boxShadow: "0 2px 6px rgba(15, 23, 42, 0.04)",
            }}
          >
            <div style={{ fontSize: "0.74rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.4px" }}>
              {card.label}
            </div>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: card.color || "#182334", marginTop: "0.15rem" }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Side-by-side Analytics Panels (stacks on smaller screens) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1rem",
          alignItems: "start",
        }}
      >
        {/* Round-wise Performance Chart */}
        <div
          className="analytics-card"
          data-pdf-section
          style={{ margin: 0, padding: "1rem 1.15rem" }}
        >
          <h3 style={{ margin: "0 0 0.75rem", fontSize: "1rem", fontWeight: 700, color: "#182334" }}>
            Round-wise Performance
          </h3>
          {totalRounds > 0 ? (
            <div style={{ height: "235px", position: "relative" }}>
              <Bar
                data={{
                  labels: roundLabels,
                  datasets: [
                    {
                      label: "Attended",
                      data: attendedData,
                      backgroundColor: "rgba(59, 130, 246, 0.65)",
                      borderColor: "#2563eb",
                      borderWidth: 1,
                      borderRadius: 4,
                      maxBarThickness: 36,
                    },
                    {
                      label: "Selected",
                      data: selectedData,
                      backgroundColor: "rgba(16, 185, 129, 0.7)",
                      borderColor: "#059669",
                      borderWidth: 1,
                      borderRadius: 4,
                      maxBarThickness: 36,
                    },
                    {
                      label: "Rejected",
                      data: rejectedData,
                      backgroundColor: "rgba(239, 68, 68, 0.65)",
                      borderColor: "#dc2626",
                      borderWidth: 1,
                      borderRadius: 4,
                      maxBarThickness: 36,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1, color: "#475569" }, grid: { color: "rgba(15,23,42,0.06)" } },
                    x: { ticks: { color: "#475569" }, grid: { display: false } },
                  },
                  plugins: {
                    legend: { position: "top", labels: { color: "#334155", boxWidth: 12, padding: 12, font: { size: 12 } } },
                    title: { display: false },
                    datalabels: {
                      display: (ctx) => Number(ctx.dataset.data[ctx.dataIndex] || 0) > 0,
                      color: "#1e293b",
                      anchor: "end",
                      align: "top",
                      offset: -2,
                      font: { weight: "bold", size: 11 },
                      formatter: (value) => (value > 0 ? value : ""),
                    },
                  },
                }}
              />
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
              No rounds configured for this company.
            </p>
          )}
        </div>

        {/* Round-wise Success Rate Vertical Bar Chart */}
        <div
          className="analytics-card"
          data-pdf-section
          style={{ margin: 0, padding: "1rem 1.15rem" }}
        >
          <h3 style={{ margin: "0 0 0.75rem", fontSize: "1rem", fontWeight: 700, color: "#182334" }}>
            Round-wise Success Rate
          </h3>
          {totalRounds > 0 ? (
            <div style={{ height: "235px", position: "relative" }}>
              <Bar
                data={{
                  labels: roundLabels,
                  datasets: [
                    {
                      label: "Success Rate (%)",
                      data: successRates.map((r) => (r === null ? 0 : r)),
                      backgroundColor: "rgba(245, 158, 11, 0.72)",
                      borderColor: "#d97706",
                      borderWidth: 1,
                      borderRadius: 4,
                      maxBarThickness: 36,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100,
                      ticks: { callback: (v) => `${v}%`, color: "#475569" },
                      grid: { color: "rgba(15,23,42,0.06)" },
                    },
                    x: { ticks: { color: "#475569" }, grid: { display: false } },
                  },
                  plugins: {
                    legend: { position: "top", labels: { color: "#334155", boxWidth: 12, padding: 12, font: { size: 12 } } },
                    title: { display: false },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => {
                          const rawRate = successRates[ctx.dataIndex];
                          if (rawRate === null) return "No attendance recorded";
                          return `Success Rate: ${rawRate}% (${selectedData[ctx.dataIndex]}/${attendedData[ctx.dataIndex]})`;
                        },
                      },
                    },
                    datalabels: {
                      display: (ctx) => successRates[ctx.dataIndex] !== null && successRates[ctx.dataIndex] > 0,
                      color: "#1e293b",
                      anchor: "end",
                      align: "top",
                      offset: -2,
                      font: { weight: "bold", size: 11 },
                      formatter: (value, ctx) => {
                        const rawRate = successRates[ctx.dataIndex];
                        return rawRate !== null && rawRate > 0 ? `${rawRate.toFixed(1)}%` : "";
                      },
                    },
                  },
                }}
              />
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
              No round data available yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyAnalyticsView;
