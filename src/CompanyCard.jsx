import React from "react";
import { FaTrash, FaPencilAlt } from "react-icons/fa";

const formatCtc = (ctc) => {
  if (ctc === null || ctc === undefined || String(ctc).trim() === "") {
    return "Not Specified";
  }
  const str = String(ctc).trim();
  return /lpa$/i.test(str) ? str : `${str} LPA`;
};

const CompanyCard = ({ company, handleCompanyClick, handleEditCompany, handleDeleteCompany }) => {
  const isOffCampus = company.recruitmentType === "Off Campus";

  return (
    <div
      key={company._id}
      className="admin-company-card"
      onClick={() => handleCompanyClick(company)}
      style={{
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        padding: "1.15rem 1.25rem",
      }}
    >
      <div
        className="admin-company-header"
        style={{ gap: "0.5rem", alignItems: "flex-start", marginBottom: "0.55rem" }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3
            className="admin-company-black"
            style={{
              margin: 0,
              fontSize: "1.12rem",
              fontWeight: 700,
              lineHeight: 1.25,
              wordBreak: "break-word",
            }}
          >
            {company.name.toUpperCase()}
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.3rem" }}>
            <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#1d4ed8" }}>
              {company.position}
            </span>
            {isOffCampus && (
              <span
                style={{
                  background: "#dbeafe",
                  color: "#1e40af",
                  border: "1px solid #93c5fd",
                  display: "inline-block",
                  padding: "2px 9px",
                  borderRadius: "9999px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  lineHeight: 1.4,
                }}
              >
                Off Campus
              </span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexShrink: 0, paddingTop: "2px" }}>
          {handleEditCompany && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEditCompany(company);
              }}
              title="Edit Company"
              aria-label={`Edit ${company.name}`}
              style={{
                background: "transparent",
                color: "#374151",
                border: "none",
                padding: 0,
                boxShadow: "none",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.95rem",
                lineHeight: 1,
                transition: "color 0.2s ease, opacity 0.2s ease",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#2563eb"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#374151"; }}
            >
              <FaPencilAlt />
            </button>
          )}
          <button
            className="admin-delete-company-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteCompany(company._id);
            }}
            title="Delete Company"
            aria-label={`Delete ${company.name}`}
          >
            <FaTrash className="admin-delete-icon-white" />
          </button>
        </div>
      </div>

      {/* Clean Meta Rows */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.45rem 0.85rem",
          fontSize: "0.92rem",
          marginBottom: "0.9rem",
        }}
      >
        <div>
          <span style={{ color: "#64748b", fontWeight: 500 }}>CTC: </span>
          <span style={{ color: "#0f172a", fontWeight: 600 }}>{formatCtc(company.ctc)}</span>
        </div>
        <div>
          <span style={{ color: "#64748b", fontWeight: 500 }}>Date: </span>
          <span style={{ color: "#0f172a", fontWeight: 600 }}>{company.interviewDate}</span>
        </div>
        <div
          style={{
            gridColumn: "1 / -1",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={company.jobLocation || "Not Specified"}
        >
          <span style={{ color: "#64748b", fontWeight: 500 }}>Location: </span>
          <span style={{ color: "#0f172a", fontWeight: 600 }}>
            {company.jobLocation ? company.jobLocation : "Not Specified"}
          </span>
        </div>
      </div>

      {/* Pinned Compact Requirements Box */}
      <div
        style={{
          marginTop: "auto",
          background: "rgba(255, 255, 255, 0.72)",
          border: "1px solid rgba(148, 163, 184, 0.28)",
          borderRadius: "10px",
          padding: "0.75rem 0.9rem",
        }}
      >
        <div
          style={{
            fontSize: "0.76rem",
            fontWeight: 700,
            color: "#64748b",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            marginBottom: "0.5rem",
          }}
        >
          Requirements
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "0.45rem 0.65rem",
            fontSize: "0.9rem",
          }}
        >
          <div>
            <span style={{ color: "#64748b" }}>10th: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.tenth}%</span>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>12th: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.twelfth}%</span>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>Dip: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.diploma}%</span>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>CGPA: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.cgpa}</span>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>HOA: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.historyofArrears}</span>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>CA: </span>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{company.currentArrears}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyCard;
