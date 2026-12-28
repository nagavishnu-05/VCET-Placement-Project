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
      style={{ cursor: "pointer" }}
    >
      <div className="admin-company-header" style={{ gap: "0.5rem" }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3 className="admin-company-black" style={{ marginBottom: isOffCampus ? "0.3rem" : 0 }}>
            {company.name.toUpperCase()}
          </h3>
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
                letterSpacing: "0.01em",
              }}
            >
              Off Campus
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexShrink: 0 }}>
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
      <div className="admin-company-details">
        <p className="admin-company-black">
          <strong>Position:</strong> <span>{company.position}</span>
        </p>
        <p className="admin-company-black">
          <strong>CTC:</strong> <span>{formatCtc(company.ctc)}</span>
        </p>
        <p className="admin-company-black">
          <strong>Location:</strong>{" "}
          <span>{company.jobLocation ? company.jobLocation : "Not Specified"}</span>
        </p>
        <p className="admin-company-black">
          <strong>Description:</strong> <span>{company.description}</span>
        </p>
        <p className="admin-company-black">
          <strong>Interview Date:</strong> <span>{company.interviewDate}</span>
        </p>
        <div className="admin-company-requirements">
          <h4 className="admin-company-black">Requirements</h4>
          <p className="admin-company-black">10th: <span>{company.tenth}%</span></p>
          <p className="admin-company-black">12th: <span>{company.twelfth}%</span></p>
          <p className="admin-company-black">Diploma: <span>{company.diploma}%</span></p>
          <p className="admin-company-black">CGPA: <span>{company.cgpa}</span></p>
          <p className="admin-company-black">History of Arrears: <span>{company.historyofArrears}</span></p>
          <p className="admin-company-black">Current Arrears: <span>{company.currentArrears}</span></p>
        </div>
      </div>
    </div>
  );
};

export default CompanyCard;
