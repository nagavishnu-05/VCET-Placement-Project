import React, { useRef, useState } from "react";
import { Bar } from 'react-chartjs-2';
import { FaFilePdf, FaWhatsapp } from "react-icons/fa";
import { exportAnalyticsPdf } from './exportAnalyticsPdf';

const AnalyticsView = ({
  maxRounds,
  totalRoundAttended,
  totalRoundCleared,
  companies,
  studentInformationsDetail,
  totalPlacedStudents,
  generatePlacedStudentsMessage,
  generateOverallStatsMessage,
  year,
  analyticsSummary,
  analyticsLoading = false,
  analyticsError = false,
}) => {
  const analyticsRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);
  const overallFileName = `${String(Number(year) - 4).slice(-2)}-${String(year).slice(-2)}-Overall-Placement-Stats.pdf`;

  const overall = analyticsSummary?.overall;
  const placementInterestedCount =
    overall?.placementInterested ??
    studentInformationsDetail.filter(
      (s) => s.studentPlacementInterest && s.studentPlacementInterest.trim().toLowerCase() === "yes"
    ).length;
  const totalStudentsCount = overall?.totalStudents ?? studentInformationsDetail.length;
  const notInterestedCount = overall?.notInterested ?? Math.max(0, totalStudentsCount - placementInterestedCount);
  const uniquePlacedCount = overall?.uniquePlacedCount ?? totalPlacedStudents.count;
  const totalOffersCount = overall?.totalOffers ?? null;
  const multiOfferCount = overall?.multiOfferStudentsCount ?? null;
  const unplacedInterestedCount =
    overall?.unplacedInterestedCount ?? Math.max(0, placementInterestedCount - uniquePlacedCount);
  const placementPctText =
    overall !== undefined
      ? `${overall.placementPercentage}%`
      : totalPlacedStudents.loading
      ? "..."
      : placementInterestedCount > 0
      ? ((totalPlacedStudents.count / placementInterestedCount) * 100).toFixed(1) + "%"
      : "0%";

  const outcomes = analyticsSummary?.outcomes || [];
  const recTypes = analyticsSummary?.recruitmentTypes;
  const companyCtc = analyticsSummary?.ctc?.companyLevel;
  const studentCtc = analyticsSummary?.ctc?.studentSelectedLevel;

  return (
    <div className="analytics-container" ref={analyticsRef}>
      {/* Round-wise Analytics with Charts */}
      <div className="analytics-card" data-pdf-section>
        <h3>Round-wise Performance</h3>
        <div className="analytics-stats">
          <div className="chart-container">
            <Bar
              data={{
                labels: Array.from({ length: maxRounds }, (_, i) => `Round ${i + 1}`),
                datasets: [
                  {
                    label: 'Students Attended',
                    data: totalRoundAttended.slice(0, maxRounds),
                    backgroundColor: 'rgba(54, 162, 235, 0.5)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1,
                    order: 2
                  },
                  {
                    label: 'Students Selected',
                    data: totalRoundCleared.slice(0, maxRounds),
                    backgroundColor: 'rgba(75, 192, 192, 0.5)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1,
                    order: 1
                  },
                  {
                    label: 'Students Rejected',
                    data: totalRoundAttended.slice(0, maxRounds).map((attended, i) => attended - totalRoundCleared[i]),
                    backgroundColor: 'rgba(255, 99, 132, 0.5)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    borderWidth: 1,
                    order: 3
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      stepSize: 1,
                      color: '#333'
                    }
                  },
                  x: {
                    ticks: {
                      color: '#333'
                    }
                  }
                },
                plugins: {
                  legend: {
                    position: 'top',
                    labels: {
                      color: '#333'
                    }
                  },
                  title: {
                    display: true,
                    text: 'Round-wise Student Performance',
                    color: '#333'
                  },
                  datalabels: {
                    display: true,
                    color: '#333',
                    font: {
                      weight: 'bold',
                      size: 12
                    },
                    formatter: (value) => value > 0 ? value : ''
                  }
                }
              }}
            />
          </div>

          {/* Success Rate Graph */}
          <div className="chart-container">
            <Bar
              data={{
                labels: Array.from({ length: maxRounds }, (_, i) => `Round ${i + 1}`),
                datasets: [{
                  label: 'Success Rate (%)',
                  data: totalRoundAttended.slice(0, maxRounds).map((attended, i) => attended > 0 ? (totalRoundCleared[i] / attended) * 100 : 0),
                  backgroundColor: 'rgba(255, 159, 64, 0.5)',
                  borderColor: 'rgba(255, 159, 64, 1)',
                  borderWidth: 1,
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                      callback: value => value + '%',
                      color: '#333'
                    }
                  },
                  x: {
                    ticks: {
                      color: '#333'
                    }
                  }
                },
                plugins: {
                  legend: {
                    position: 'top',
                    labels: {
                      color: '#333'
                    }
                  },
                  title: {
                    display: true,
                    text: 'Round-wise Success Rate',
                    color: '#333'
                  },
                  datalabels: {
                    display: true,
                    color: '#333',
                    font: {
                      weight: 'bold',
                      size: 12
                    },
                    formatter: (value) => value > 0 ? value.toFixed(1) + '%' : ''
                  }
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="analytics-card" data-pdf-section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3>Overall Performance</h3>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              className="analytics-pdf-btn"
              onClick={async () => {
                setIsExporting(true);
                try {
                  await exportAnalyticsPdf(analyticsRef.current, overallFileName, {
                    orientation: "portrait",
                    singlePage: false,
                    title: "Velammal College of Engineering and Technology",
                    subtitle: "Department of Computer Science and Engineering",
                    batchLabel: `${Number(year) - 4}-${year}`,
                  });
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting}
            >
              <FaFilePdf /> {isExporting ? 'Preparing PDF...' : 'Download PDF'}
            </button>
            <button
              className="whatsapp-btn whatsapp-btn-selected"
              onClick={async () => {
                const message = await generatePlacedStudentsMessage();
                const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
                window.open(whatsappUrl, '_blank');
              }}
              style={{
                background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                border: 'none',
                color: 'white',
                padding: '0.75rem 1.25rem',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 15px rgba(37, 211, 102, 0.3)',
                transition: 'all 0.3s ease',
                transform: 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 20px rgba(37, 211, 102, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 15px rgba(37, 211, 102, 0.3)';
              }}
            >
              <FaWhatsapp style={{ width: '18px', height: '18px' }} />
              Only Selected Offers
            </button>
            <button
              className="whatsapp-btn whatsapp-btn-stats"
              onClick={async () => {
                const message = await generateOverallStatsMessage();
                const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
                window.open(whatsappUrl, '_blank');
              }}
              style={{
                background: 'linear-gradient(135deg, #075E54 0%, #128C7E 100%)',
                border: 'none',
                color: 'white',
                padding: '0.75rem 1.25rem',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 15px rgba(7, 94, 84, 0.3)',
                transition: 'all 0.3s ease',
                transform: 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 20px rgba(7, 94, 84, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 15px rgba(7, 94, 84, 0.3)';
              }}
            >
              <FaWhatsapp style={{ width: '18px', height: '18px' }} />
              Overall Stats
            </button>
          </div>
        </div>
        {analyticsError && (
          <div style={{ marginBottom: "0.75rem", padding: "0.5rem 0.75rem", borderRadius: "6px", background: "#fee2e2", color: "#991b1b", fontSize: "0.8rem" }}>
            Unable to load detailed analytics summary. Please refresh or re-login.
          </div>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "0.85rem",
          }}
        >
          {[
            { label: "Total Companies", value: overall?.totalCompanies ?? companies.length },
            { label: "Total Students", value: totalStudentsCount },
            { label: "Placement Interested", value: placementInterestedCount },
            { label: "Not Interested", value: notInterestedCount },
            {
              label: "Unique Placed Students",
              value: overall ? uniquePlacedCount : totalPlacedStudents.loading ? "..." : uniquePlacedCount,
            },
            {
              label: "Total Offers",
              value: overall ? totalOffersCount : analyticsLoading ? "..." : analyticsError ? "Error" : "—",
            },
            {
              label: "Unplaced (Interested)",
              value: overall ? unplacedInterestedCount : totalPlacedStudents.loading ? "..." : unplacedInterestedCount,
            },
            {
              label: "Multi-Offer Students",
              value: overall ? multiOfferCount : analyticsLoading ? "..." : analyticsError ? "Error" : "—",
            },
            { label: "Placement Percentage", value: placementPctText },
          ].map((card) => (
            <div
              key={card.label}
              className="stat-item"
              style={{
                margin: 0,
                padding: "0.85rem 0.9rem",
                width: "100%",
                minWidth: 0,
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
                minHeight: "82px",
              }}
            >
              <p className="stat-label" style={{ margin: "0 0 0.3rem", fontSize: "0.82rem", lineHeight: 1.25 }}>
                {card.label}
              </p>
              <p className="stat-value" style={{ margin: 0, fontSize: "1.45rem", fontWeight: 700, lineHeight: 1.2 }}>
                {card.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* On Campus / Off Campus Breakdown */}
      {recTypes && (
        <div className="analytics-card" data-pdf-section>
          <h3>On Campus &amp; Off Campus Summary</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginTop: "0.75rem" }}>
            {[
              { title: "On Campus", stats: recTypes.onCampus, color: "#166534", bg: "#f0fdf4", border: "#bbf7d0" },
              { title: "Off Campus", stats: recTypes.offCampus, color: "#1e40af", bg: "#eff6ff", border: "#bfdbfe" },
            ].map(({ title, stats, color, bg, border }) => (
              <div
                key={title}
                style={{
                  background: bg,
                  border: `1px solid ${border}`,
                  borderRadius: "10px",
                  padding: "0.95rem 1.1rem",
                }}
              >
                <div style={{ fontWeight: 700, color, marginBottom: "0.6rem", fontSize: "0.95rem" }}>
                  {title}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", fontSize: "0.82rem" }}>
                  <div>
                    <div style={{ color: "#4b5563" }}>Companies</div>
                    <div style={{ fontWeight: 700, fontSize: "1.15rem", color: "#111827" }}>{stats.companies}</div>
                  </div>
                  <div>
                    <div style={{ color: "#4b5563" }}>Offers</div>
                    <div style={{ fontWeight: 700, fontSize: "1.15rem", color: "#111827" }}>{stats.offers}</div>
                  </div>
                  <div>
                    <div style={{ color: "#4b5563" }}>Unique Placed</div>
                    <div style={{ fontWeight: 700, fontSize: "1.15rem", color: "#111827" }}>{stats.uniquePlaced}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p style={{ margin: "0.6rem 0 0", fontSize: "0.76rem", color: "#6b7280" }}>
            Students holding offers in both categories are deduplicated in the overall Unique Placed Students total ({uniquePlacedCount}).
          </p>
        </div>
      )}

      {/* Recruitment Outcome Breakdown */}
      {outcomes.length > 0 && (
        <div className="analytics-card" data-pdf-section>
          <h3>Recruitment Outcome Breakdown (Offers)</h3>
          <div className="analytics-stats">
            <div className="chart-container" style={{ maxHeight: "260px" }}>
              <Bar
                data={{
                  labels: outcomes.map((o) => o.label),
                  datasets: [
                    {
                      label: "Offers Count",
                      data: outcomes.map((o) => o.count),
                      backgroundColor: [
                        "rgba(59, 130, 246, 0.55)",
                        "rgba(16, 185, 129, 0.55)",
                        "rgba(139, 92, 246, 0.55)",
                        "rgba(245, 158, 11, 0.55)",
                      ],
                      borderColor: [
                        "rgba(59, 130, 246, 1)",
                        "rgba(16, 185, 129, 1)",
                        "rgba(139, 92, 246, 1)",
                        "rgba(245, 158, 11, 1)",
                      ],
                      borderWidth: 1,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1, color: "#333" } },
                    x: { ticks: { color: "#333" } },
                  },
                  plugins: {
                    legend: { display: false },
                    datalabels: {
                      display: true,
                      color: "#333",
                      font: { weight: "bold", size: 12 },
                      formatter: (v) => (v > 0 ? v : ""),
                    },
                  },
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* CTC Analytics (prioritizes Student Selected Offer CTC, with Company-level as secondary) */}
      <div className="analytics-card" data-pdf-section>
        <h3>CTC Analytics (Annual LPA)</h3>
        {(() => {
          const hasStudentCtc = studentCtc && studentCtc.recordedCount > 0;
          const hasCompanyCtc = companyCtc && companyCtc.recordedCount > 0;
          const primaryCtc = hasStudentCtc ? studentCtc : companyCtc;
          if (!primaryCtc || primaryCtc.recordedCount === 0) {
            return (
              <p style={{ margin: "0.5rem 0 0", color: "#6b7280", fontSize: "0.88rem" }}>
                No CTC values recorded yet. Add annual CTC (in LPA) via Edit Company to view salary analytics.
              </p>
            );
          }
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ fontSize: "0.78rem", color: "#4b5563" }}>
                {hasStudentCtc ? (
                  <>
                    Based on <strong>{studentCtc.recordedCount}</strong> student selected offers with recorded CTC
                  </>
                ) : (
                  <>
                    Company-level CTC coverage: <strong>{companyCtc.recordedCount}</strong> of{" "}
                    <strong>{overall?.totalCompanies ?? companies.length}</strong> companies
                  </>
                )}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "0.85rem",
                }}
              >
                {[
                  { label: "Highest CTC", value: `${primaryCtc.highest} LPA` },
                  { label: "Lowest CTC", value: `${primaryCtc.lowest} LPA` },
                  { label: "Average CTC", value: `${primaryCtc.average} LPA` },
                  { label: "Median CTC", value: `${primaryCtc.median} LPA` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="stat-item"
                    style={{
                      margin: 0,
                      padding: "0.85rem 0.9rem",
                      width: "100%",
                      minWidth: 0,
                      boxSizing: "border-box",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      alignItems: "center",
                      textAlign: "center",
                      minHeight: "82px",
                    }}
                  >
                    <p className="stat-label" style={{ margin: "0 0 0.3rem", fontSize: "0.82rem", lineHeight: 1.25 }}>
                      {item.label}
                    </p>
                    <p className="stat-value" style={{ margin: 0, fontSize: "1.4rem", fontWeight: 700, lineHeight: 1.2 }}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {hasStudentCtc && hasCompanyCtc && (
                <div style={{ fontSize: "0.82rem", color: "#374151", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "0.65rem 0.9rem" }}>
                  <strong>All Visiting Companies CTC</strong> ({companyCtc.recordedCount} of{" "}
                  {overall?.totalCompanies ?? companies.length} companies): Highest{" "}
                  <strong>{companyCtc.highest} LPA</strong> • Lowest <strong>{companyCtc.lowest} LPA</strong> • Average{" "}
                  <strong>{companyCtc.average} LPA</strong> • Median <strong>{companyCtc.median} LPA</strong>
                </div>
              )}

              {companyCtc?.bands?.length > 0 && (
              <div className="chart-container" style={{ maxHeight: "240px" }}>
                <Bar
                  data={{
                    labels: companyCtc.bands.map((b) => b.label),
                    datasets: [
                      {
                        label: "Companies",
                        data: companyCtc.bands.map((b) => b.count),
                        backgroundColor: "rgba(37, 99, 235, 0.55)",
                        borderColor: "rgba(37, 99, 235, 1)",
                        borderWidth: 1,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: { beginAtZero: true, ticks: { stepSize: 1, color: "#333" } },
                      x: { ticks: { color: "#333" } },
                    },
                    plugins: {
                      legend: { display: false },
                      title: { display: true, text: "Package Distribution (Companies)", color: "#333" },
                      datalabels: {
                        display: true,
                        color: "#333",
                        font: { weight: "bold", size: 12 },
                        formatter: (v) => (v > 0 ? v : ""),
                      },
                    },
                  }}
                />
              </div>
            )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default AnalyticsView;
