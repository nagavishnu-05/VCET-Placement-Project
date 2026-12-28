import React, { useMemo, useState } from "react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];

const PALETTES = {
  leetcode: ["#e2e8f0", "#fbbf24", "#ea8a0c", "#c65d06", "#8c3507"],
  github: ["#e2e8f0", "#86ce96", "#37a85a", "#18783c", "#064e2a"],
};

function getLevel(count, maxCount) {
  if (!count || count <= 0) return 0;
  if (maxCount <= 1) return 1;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function formatReadableDate(isoDate) {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

const ActivityHeatmap = ({
  dailyActivity = [],
  theme = "github",
  unitLabel = "contribution",
  title = "Activity Calendar",
}) => {
  const [selectedCell, setSelectedCell] = useState(null);
  const colors = PALETTES[theme] || PALETTES.github;

  const { weeks, monthLabels, totalCount, rangeStart, rangeEnd } = useMemo(() => {
    const map = new Map();
    let total = 0;
    dailyActivity.forEach((d) => {
      if (!d?.date) return;
      const c = Number(d.count || 0);
      total += c;
      map.set(d.date, (map.get(d.date) || 0) + c);
    });

    const end = new Date();
    end.setUTCHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 364);
    const rStart = start.toISOString().slice(0, 10);
    const rEnd = end.toISOString().slice(0, 10);

    const gridStart = new Date(start);
    gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay());

    const wks = [];
    let maxC = 0;
    const cursor = new Date(gridStart);

    for (let w = 0; w < 54; w++) {
      if (cursor > end) break;
      const days = [];
      for (let d = 0; d < 7; d++) {
        const iso = cursor.toISOString().slice(0, 10);
        if (cursor < start || cursor > end) {
          days.push(null);
        } else {
          const count = map.get(iso) || 0;
          if (count > maxC) maxC = count;
          days.push({ date: iso, count, month: cursor.getUTCMonth() });
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      wks.push(days);
    }

    const rawLabels = [];
    let lastMonth = -1;
    wks.forEach((days, colIdx) => {
      const firstInRange = days.find((d) => d !== null);
      if (!firstInRange) return;
      if (firstInRange.month !== lastMonth) {
        lastMonth = firstInRange.month;
        rawLabels.push({ index: colIdx, label: MONTHS[firstInRange.month] });
      }
    });

    const filteredLabels = [];
    rawLabels.forEach((lbl, idx) => {
      const prev = filteredLabels[filteredLabels.length - 1];
      if (!prev) {
        const next = rawLabels[idx + 1];
        if (next && next.index - lbl.index < 3) return;
        filteredLabels.push(lbl);
      } else if (lbl.index - prev.index >= 3) {
        filteredLabels.push(lbl);
      }
    });

    const enriched = wks.map((days) =>
      days.map((cell) => (cell ? { ...cell, level: getLevel(cell.count, maxC) } : null))
    );

    return {
      weeks: enriched,
      monthLabels: filteredLabels,
      totalCount: total,
      rangeStart: rStart,
      rangeEnd: rEnd,
    };
  }, [dailyActivity]);

  if (!dailyActivity || dailyActivity.length === 0) {
    return (
      <div
        style={{
          padding: "1rem",
          borderRadius: "14px",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          color: "#475569",
          fontSize: "0.86rem",
        }}
      >
        No recorded daily activity available for this period.
      </div>
    );
  }

  const colCount = weeks.length;

  return (
    <div
      style={{
        width: "100%",
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "16px",
        padding: "1.1rem 1.25rem",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "0.8rem",
        }}
      >
        <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#1e293b" }}>
          {title}: <strong>{totalCount.toLocaleString()}</strong> {unitLabel}
          {totalCount === 1 ? "" : "s"}
        </span>
        <span style={{ fontSize: "0.78rem", color: "#475569" }}>
          {formatReadableDate(rangeStart)} – {formatReadableDate(rangeEnd)}
        </span>
      </div>

      {/* Light plot area */}
      <div
        style={{
          width: "100%",
          overflowX: "auto",
          padding: "0.95rem 1rem",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "32px minmax(680px, 1fr)",
            columnGap: "8px",
            rowGap: "6px",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div />

          {/* Month labels aligned to week columns */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              columnGap: "4px",
              height: "18px",
            }}
          >
            {monthLabels.map((m) => (
              <span
                key={`${m.index}-${m.label}`}
                style={{
                  gridColumn: `${m.index + 1} / span 3`,
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  color: "#475569",
                  whiteSpace: "nowrap",
                  lineHeight: "18px",
                }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* Weekday labels */}
          <div
            style={{
              display: "grid",
              gridTemplateRows: "repeat(7, 1fr)",
              rowGap: "4px",
              height: "100%",
            }}
          >
            {WEEKDAYS.map((day, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  color: "#475569",
                  display: "flex",
                  alignItems: "center",
                  lineHeight: 1,
                }}
              >
                {day}
              </span>
            ))}
          </div>

          {/* Square calendar cells */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              columnGap: "4px",
              width: "100%",
            }}
          >
            {weeks.map((days, wIdx) => (
              <div
                key={wIdx}
                style={{
                  display: "grid",
                  gridTemplateRows: "repeat(7, 1fr)",
                  rowGap: "4px",
                }}
              >
                {days.map((cell, dIdx) =>
                  cell ? (
                    <button
                      key={cell.date}
                      type="button"
                      aria-label={`${formatReadableDate(cell.date)}: ${cell.count} ${unitLabel}${cell.count === 1 ? "" : "s"}`}
                      title={`${formatReadableDate(cell.date)} — ${cell.count} ${unitLabel}${cell.count === 1 ? "" : "s"}`}
                      onMouseEnter={() => setSelectedCell(cell)}
                      onFocus={() => setSelectedCell(cell)}
                      onClick={() => setSelectedCell(cell)}
                      style={{
                        width: "100%",
                        aspectRatio: "1 / 1",
                        minWidth: "10px",
                        padding: 0,
                        border:
                          selectedCell?.date === cell.date
                            ? "1.5px solid #1e293b"
                            : "1px solid rgba(15, 23, 42, 0.06)",
                        borderRadius: "3px",
                        background: colors[cell.level],
                        cursor: "pointer",
                      }}
                    />
                  ) : (
                    <div
                      key={`empty-${wIdx}-${dIdx}`}
                      style={{ width: "100%", aspectRatio: "1 / 1", minWidth: "10px" }}
                    />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer: date readout + legend */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginTop: "0.75rem",
          fontSize: "0.78rem",
          color: "#475569",
        }}
      >
        <span>
          {selectedCell ? (
            <>
              <strong style={{ color: "#1e293b" }}>{formatReadableDate(selectedCell.date)}</strong>:{" "}
              {selectedCell.count} {unitLabel}
              {selectedCell.count === 1 ? "" : "s"}
            </>
          ) : (
            "Hover or tap a day to inspect activity."
          )}
        </span>

        <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span>Less</span>
          {colors.map((c, i) => (
            <span
              key={i}
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "3px",
                background: c,
                border: "1px solid rgba(15, 23, 42, 0.1)",
                display: "inline-block",
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

export default ActivityHeatmap;
