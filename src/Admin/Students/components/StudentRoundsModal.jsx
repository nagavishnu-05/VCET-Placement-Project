import React, { useState, useEffect } from "react";
import { FaTimes, FaPencilAlt } from "react-icons/fa";

const StudentRoundsModal = ({
  showRoundDetails,
  setShowRoundDetails,
  companies = [],
  selectedOffers = {},
  handleOfferSelection = () => {},
  studentView = null,
}) => {
  const [isEditing, setIsEditing] = useState(false);

  // --- HELPER: Eligible selected offer entries (authoritative rule: finalResult === true || "Selected") ---
  const getEligibleOfferEntries = (companiesData = []) => {
    if (!Array.isArray(companiesData)) return [];

    const seen = new Set();
    return companiesData
      .filter((companyData) => companyData && companyData.companyId)
      .filter((companyData) => {
        const finalResult = companyData.finalResult;
        if (!(finalResult === true || finalResult === "Selected")) return false;
        const company = companies.find(
          (comp) => comp && comp._id === companyData.companyId
        );
        if (!company || !company.name) return false;
        const key = `${companyData.companyId}::${companyData.roleId || "legacy"}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  };

  // --- HELPER: Unique companies for the existing Selected Offer dropdown ---
  const getSelectedCompanies = (companiesData = []) => {
    const seen = new Set();
    return getEligibleOfferEntries(companiesData)
      .map((companyData) => {
        if (seen.has(companyData.companyId)) return null;
        seen.add(companyData.companyId);
        const company = companies.find((comp) => comp && comp._id === companyData.companyId);
        return company ? { companyId: companyData.companyId, companyName: company.name } : null;
      })
      .filter(Boolean);
  };

  useEffect(() => {
    if (showRoundDetails && studentView && studentView.studentId) {
      const eligibleCompanies = getSelectedCompanies(studentView.companies);
      if (eligibleCompanies.length === 1) {
        const singleCompanyId = eligibleCompanies[0].companyId;
        const currentSavedOffer = selectedOffers[studentView.studentId];
        if (currentSavedOffer !== singleCompanyId) {
          handleOfferSelection(studentView.studentId, singleCompanyId);
        }
      }
      setIsEditing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRoundDetails, studentView, selectedOffers]);

  if (!showRoundDetails || !studentView || !studentView.studentId) {
    return null;
  }

  const eligibleCompanies = getSelectedCompanies(studentView.companies);
  const offersCount = getEligibleOfferEntries(studentView.companies).length;

  const currentSelectedCompanyId = selectedOffers[studentView.studentId];
  const currentSelectedCompany = companies.find(
    (c) => c._id === currentSelectedCompanyId
  );
  const displayOfferName = currentSelectedCompany
    ? currentSelectedCompany.name
    : "None Selected";

  return (
    <div className="student-rounds-modal">
      <div className="student-rounds-content">
        <div className="student-rounds-header">
          <h2>
            {studentView.studentName || "N/A"}{" "}
            ({studentView.studentRegisterNumber || "N/A"}) - Company Rounds
          </h2>

          <div className="student-rounds-header-actions">
            {eligibleCompanies.length > 0 && (
              <div
                className="offer-selection-container"
                style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}
              >
                <span
                  style={{
                    background: "#dbeafe",
                    color: "#1e40af",
                    border: "1px solid #93c5fd",
                    borderRadius: "9999px",
                    padding: "2px 10px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  Offers: {offersCount}
                </span>

                <label
                  htmlFor="offer-select"
                  className="offer-label"
                  style={{ marginBottom: 0 }}
                >
                  Selected Offer:
                </label>

                {isEditing ? (
                  <select
                    id="offer-select"
                    className="offer-dropdown"
                    value={selectedOffers[studentView.studentId] || ""}
                    onChange={(e) => {
                      const newValue = e.target.value;
                      handleOfferSelection(studentView.studentId, newValue);
                      setIsEditing(false);
                    }}
                    autoFocus
                    onBlur={() => setIsEditing(false)}
                    style={{ padding: "5px", borderRadius: "4px" }}
                  >
                    <option value="">Select Company</option>
                    {eligibleCompanies.map(({ companyId, companyName }) => (
                      <option key={companyId} value={companyId}>
                        {companyName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <span
                      style={{
                        fontWeight: "bold",
                        marginRight: "5px",
                        color: "#374151",
                      }}
                    >
                      {displayOfferName}
                    </span>
                    <button
                      onClick={() => setIsEditing(true)}
                      style={{
                        background: "transparent",
                        color: "#3b82f6",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "1.1rem",
                        display: "flex",
                        alignItems: "center",
                      }}
                      title="Edit Offer"
                    >
                      <FaPencilAlt />
                    </button>
                  </>
                )}
              </div>
            )}

            <button
              className="student-rounds-close"
              onClick={() => setShowRoundDetails(false)}
              style={{ marginLeft: "15px" }}
            >
              <FaTimes />
            </button>
          </div>
        </div>

        <div className="student-rounds-body">
          {Array.isArray(studentView.companies) &&
          studentView.companies.length > 0 ? (
            <div className="company-rounds-grid">
              {studentView.companies.map((companyData) => {
                if (!companyData || !companyData.companyId) return null;
                const company = companies.find(
                  (c) => c && c._id === companyData.companyId
                );
                if (!company) return null;

                const companyId = companyData.companyId;
                const cardKey = `${companyId}-${companyData.roleId || "legacy"}`;
                const rounds = companyData.rounds || {};
                const finalResult = companyData.finalResult;
                const studentRole = companyData.studentRole;

                return (
                  <div key={cardKey} className="company-round-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <div>
                        <h3 className="company-name" style={{ marginBottom: 0 }}>
                          {company.name}
                        </h3>
                        {companyData.roleTitle && (
                          <div style={{ fontSize: "0.78rem", color: "#6b7280" }}>
                            {companyData.roleTitle}
                            {companyData.ctc ? ` • ${companyData.ctc}` : ""}
                          </div>
                        )}
                      </div>

                      {finalResult === true && studentRole && (
                        <div
                          className="role-badge"
                          style={{
                            backgroundColor: "#10b981",
                            color: "white",
                            padding: "4px 8px",
                            borderRadius: "4px",
                            fontSize: "0.875rem",
                            fontWeight: "600",
                          }}
                        >
                          {studentRole}
                        </div>
                      )}
                    </div>

                    <div className="rounds-container">
                      {Object.entries(rounds)
                        .filter(([round]) => round !== "role")
                        .map(([round, status]) => (
                          <div key={round} className="round-item">
                            <span className="round-label">
                              {round.replace("round", "Round ")}
                            </span>
                            <span
                              className={`round-status ${
                                status === true
                                  ? "selected"
                                  : status === false
                                  ? "rejected"
                                  : "pending"
                              }`}
                            >
                              {status === true
                                ? "Selected"
                                : status === false
                                ? "Rejected"
                                : "Pending"}
                            </span>
                          </div>
                        ))}

                      <div className="round-item final-status">
                        <span className="round-label">Final Status</span>
                        <span
                          className={`round-status ${
                            finalResult === true
                              ? "selected"
                              : finalResult === false
                              ? "rejected"
                              : "pending"
                          }`}
                        >
                          {finalResult === true
                            ? "Selected"
                            : finalResult === false
                            ? "Rejected"
                            : "Pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="no-rounds-message">
              No company rounds data available
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentRoundsModal;
