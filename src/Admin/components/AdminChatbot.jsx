import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  FaRobot,
  FaTimes,
  FaPaperPlane,
  FaFileExcel,
  FaTrashAlt,
} from "react-icons/fa";
import { API_BASE_URL, getAdminAuthHeaders } from "../../config/api";
import { sanitizeExportRow } from "../../utils/excelExportSafety";

const QUICK_PROMPTS = [
  "Overall On Campus summary",
  "Cleared Round 2 except Zoho",
  "Unplaced students with CGPA > 8 and 0 arrears",
  "Top 10 students by LeetCode solved",
  "Students missing GitHub link",
];

const COLUMN_LABELS = {
  registerNumber: "Reg. No.",
  name: "Name",
  company: "Company",
  highestRoundCleared: "Round",
  finalResult: "Status",
  cgpa: "CGPA",
  currentArrears: "Arrears",
  companiesAttended: "Attended",
  offersCount: "Offers",
  offers: "Companies",
  lcSolved: "LC Solved",
  lcRating: "LC Rating",
  ghRepos: "GH Repos",
  ghContributions: "GH Contrib",
  offCampusNote: "Off Campus",
};

const renderInlineBold = (text) => {
  const parts = String(text ?? "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx} style={{ fontWeight: 700, color: "#0f172a" }}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part.replace(/\*/g, "")}</React.Fragment>
    )
  );
};

const FormattedMessage = ({ text }) => {
  const lines = String(text ?? "").split("\n");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.22rem" }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} style={{ height: "0.2rem" }} />;
        if (/^-{3,}$/.test(line)) {
          return <hr key={idx} style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "0.3rem 0" }} />;
        }
        if (/^#{1,4}\s+/.test(line)) {
          const heading = line.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, "");
          return (
            <div key={idx} style={{ fontWeight: 700, fontSize: "0.82rem", color: "#0f172a", marginTop: "0.3rem" }}>
              {heading}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          const content = line.replace(/^[-*•]\s+/, "");
          return (
            <div key={idx} style={{ display: "flex", gap: "0.4rem", paddingLeft: "0.2rem", lineHeight: 1.42 }}>
              <span style={{ color: "#2563eb", fontWeight: 700 }}>•</span>
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }
        return (
          <div key={idx} style={{ lineHeight: 1.45 }}>
            {renderInlineBold(line)}
          </div>
        );
      })}
    </div>
  );
};

const AdminChatbot = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const selectedYear = localStorage.getItem("selectedYear") || "";
  const isDashboardHome = /^\/admindashboard\/?$/i.test(location.pathname);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, sending]);

  // Only show inside a selected batch workspace (not on AdminDashboard batch picker)
  if (isDashboardHome || !selectedYear) return null;

  const handleExportTable = (table) => {
    if (!table?.rows?.length) return;
    const rows = table.rows.map((r) => {
      const mapped = {};
      for (const col of table.columns) {
        mapped[COLUMN_LABELS[col] || col] = r[col] ?? "";
      }
      return sanitizeExportRow(mapped);
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "AssistantResult");
    const safeTitle = String(table.title || "placement-query")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    XLSX.writeFile(wb, `${safeTitle || "placement-query"}-${selectedYear || "batch"}.xlsx`);
  };

  const sendMessage = async (textOverride) => {
    const text = String(textOverride ?? input).trim();
    if (!text || sending) return;

    if (!selectedYear || !/^\d{4}$/.test(selectedYear)) {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "Please select a batch first from the Admin Dashboard before asking placement questions.",
          isError: true,
        },
      ]);
      return;
    }

    const userMsg = { role: "user", text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const apiHistory = messages
        .filter((m) => !m.isError && (m.role === "user" || m.role === "model"))
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await axios.post(
        `${API_BASE_URL}/api/admin/chat`,
        {
          year: selectedYear,
          message: text,
          history: apiHistory,
        },
        { headers: getAdminAuthHeaders() }
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: res.data?.reply || "No response received.",
          table: res.data?.table || null,
          offCampusNote: res.data?.offCampusNote || null,
        },
      ]);
    } catch (err) {
      const errText =
        err.response?.data?.error ||
        "Could not reach the Placement Assistant. Please verify the backend server is running.";
      setMessages((prev) => [
        ...prev,
        { role: "model", text: errText, isError: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Chat Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Placement Assistant"
        aria-label={open ? "Close Placement Assistant" : "Open Placement Assistant"}
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          width: "52px",
          height: "52px",
          borderRadius: "50%",
          border: "none",
          background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
          color: "#ffffff",
          boxShadow: "0 10px 26px rgba(37, 99, 235, 0.38)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.25rem",
          cursor: "pointer",
          zIndex: 1100,
          transition: "transform 0.15s ease",
        }}
      >
        {open ? <FaTimes /> : <FaRobot />}
      </button>

      {/* Milky-White Assistant Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="VCET Placement Assistant"
          style={{
            position: "fixed",
            bottom: "88px",
            right: "24px",
            width: "min(410px, calc(100vw - 32px))",
            height: "min(560px, calc(100vh - 120px))",
            background: "#f8f9fc",
            border: "1px solid #e1e5ec",
            borderRadius: "16px",
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.22)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            zIndex: 1100,
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "#ffffff",
              borderBottom: "1px solid #e1e5ec",
              padding: "0.85rem 1rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, color: "#182334", fontSize: "0.95rem" }}>
                <FaRobot style={{ color: "#2563eb" }} /> Placement Assistant
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.1rem" }}>
                {selectedYear
                  ? `Batch ${Number(selectedYear) - 4}–${selectedYear} • On Campus default`
                  : "Select a batch to query"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="Clear chat"
                  style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer", padding: "0.3rem", fontSize: "0.85rem" }}
                >
                  <FaTrashAlt />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer", padding: "0.3rem", fontSize: "0.95rem" }}
              >
                <FaTimes />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "0.9rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
          >
            {messages.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.45 }}>
                  Ask placement questions in plain English. Results default to{" "}
                  <strong>On Campus</strong> and note any <strong>Off Campus</strong> offers separately.
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.25rem" }}>
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        color: "#1e293b",
                        borderRadius: "999px",
                        padding: "0.35rem 0.7rem",
                        fontSize: "0.74rem",
                        fontWeight: 500,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                    maxWidth: m.table ? "100%" : "90%",
                    width: m.table ? "100%" : "auto",
                    background:
                      m.role === "user"
                        ? "#2563eb"
                        : m.isError
                        ? "#fef2f2"
                        : "#ffffff",
                    color:
                      m.role === "user"
                        ? "#ffffff"
                        : m.isError
                        ? "#991b1b"
                        : "#182334",
                    border:
                      m.role === "user"
                        ? "none"
                        : m.isError
                        ? "1px solid #fecaca"
                        : "1px solid #e1e5ec",
                    borderRadius: "12px",
                    padding: "0.6rem 0.8rem",
                    fontSize: "0.8rem",
                    lineHeight: 1.48,
                    whiteSpace: m.role === "user" ? "pre-wrap" : "normal",
                    boxShadow: "0 2px 6px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  {m.role === "user" || m.isError ? (
                    <div>{m.text}</div>
                  ) : (
                    <FormattedMessage text={m.text} />
                  )}

                  {m.offCampusNote && (
                    <div
                      style={{
                        marginTop: "0.5rem",
                        padding: "0.35rem 0.55rem",
                        background: "#fef3c7",
                        border: "1px solid #fcd34d",
                        color: "#92400e",
                        borderRadius: "6px",
                        fontSize: "0.72rem",
                      }}
                    >
                      {m.offCampusNote}
                    </div>
                  )}

                  {m.table?.rows?.length > 0 && (
                    <div style={{ marginTop: "0.6rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#475569" }}>
                          {m.table.title} ({m.table.rows.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleExportTable(m.table)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            background: "#217346",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "5px",
                            padding: "0.25rem 0.55rem",
                            fontSize: "0.7rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <FaFileExcel /> Export Excel
                        </button>
                      </div>
                      <div style={{ maxHeight: "180px", overflow: "auto", border: "1px solid #e2e8f0", borderRadius: "6px" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.7rem" }}>
                          <thead>
                            <tr style={{ background: "#f1f5f9", color: "#334155", position: "sticky", top: 0 }}>
                              {m.table.columns.map((col) => (
                                <th key={col} style={{ padding: "0.3rem 0.45rem", textAlign: "left", whiteSpace: "nowrap", borderBottom: "1px solid #e2e8f0" }}>
                                  {COLUMN_LABELS[col] || col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {m.table.rows.slice(0, 25).map((row, rIdx) => (
                              <tr key={rIdx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                {m.table.columns.map((col) => (
                                  <td key={col} style={{ padding: "0.28rem 0.45rem", whiteSpace: "nowrap" }}>
                                    {col === "offCampusNote" && row[col] ? (
                                      <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.1rem 0.35rem", borderRadius: "4px", fontSize: "0.66rem", fontWeight: 600 }}>
                                        {row[col]}
                                      </span>
                                    ) : (
                                      row[col] ?? "—"
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {m.table.rows.length > 25 && (
                          <div style={{ padding: "0.25rem 0.5rem", fontSize: "0.68rem", color: "#64748b", background: "#f8fafc", textAlign: "center" }}>
                            Showing 25 of {m.table.rows.length} — use Export Excel for full list.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div style={{ alignSelf: "flex-start", fontSize: "0.78rem", color: "#64748b", fontStyle: "italic" }}>
                Analyzing batch data...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              background: "#ffffff",
              borderTop: "1px solid #e1e5ec",
              padding: "0.65rem 0.75rem",
              display: "flex",
              gap: "0.45rem",
              alignItems: "center",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about rounds, students, CTC..."
              disabled={sending}
              style={{
                flex: 1,
                height: "36px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                padding: "0 0.7rem",
                fontSize: "0.82rem",
                color: "#182334",
                background: "#f8fafc",
                outline: "none",
              }}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: sending || !input.trim() ? "not-allowed" : "pointer",
                opacity: sending || !input.trim() ? 0.6 : 1,
              }}
            >
              <FaPaperPlane style={{ fontSize: "0.8rem" }} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AdminChatbot;
