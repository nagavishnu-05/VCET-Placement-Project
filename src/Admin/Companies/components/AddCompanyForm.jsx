import React, { useState, useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import CustomDropdown from "../../../components/CustomDropdown";

const EMPTY_FORM = {
  name: "",
  description: "",
  position: "",
  recruitmentType: "On Campus",
  ctc: "",
  jobLocation: "",
  tenth: "",
  twelfth: "",
  diploma: "",
  cgpa: "",
  historyofArrears: "",
  currentArrears: "",
  interviewDate: "",
  rounds: "",
};

const stripLpa = (val) => {
  if (val === null || val === undefined) return "";
  return String(val).replace(/\s*lpa$/i, "").trim();
};

const toDateInputValue = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (isNaN(d.getTime())) return str;
  return d.toISOString().slice(0, 10);
};

const buildInitialForm = (company) => {
  if (!company) return { ...EMPTY_FORM };
  return {
    name: company.name ?? "",
    description: company.description ?? "",
    position: company.position ?? "",
    recruitmentType: company.recruitmentType === "Off Campus" ? "Off Campus" : "On Campus",
    ctc: stripLpa(company.ctc),
    jobLocation: company.jobLocation ?? "",
    tenth: company.tenth ?? "",
    twelfth: company.twelfth ?? "",
    diploma: company.diploma ?? "",
    cgpa: company.cgpa ?? "",
    historyofArrears: company.historyofArrears ?? "",
    currentArrears: company.currentArrears ?? "",
    interviewDate: toDateInputValue(company.interviewDate),
    rounds: company.rounds ?? "",
  };
};

const AddCompanyForm = ({
  showForm,
  setShowForm,
  handleSubmit,
  companies = [],
  editingCompany = null,
  onSaveEdit = null,
  onCancelEdit = null,
  isSaving = false,
}) => {
  const isEditMode = Boolean(editingCompany && editingCompany._id);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [includePlaced, setIncludePlaced] = useState("no");
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const editingCompanyId = editingCompany?._id || null;

  useEffect(() => {
    if (showForm) {
      setFormValues(buildInitialForm(editingCompany));
      setIncludePlaced("no");
      setSelectedCompanies([]);
      setSearchTerm("");
    } else {
      setFormValues({ ...EMPTY_FORM });
      setIncludePlaced("no");
      setSelectedCompanies([]);
      setSearchTerm("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showForm, editingCompanyId]);

  if (!showForm) return null;

  const handleClose = () => {
    if (isSaving) return;
    if (isEditMode && onCancelEdit) {
      onCancelEdit();
    } else {
      setShowForm(false);
    }
  };

  const handleChange = (field) => (e) => {
    setFormValues((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const onFormSubmit = (e) => {
    if (isEditMode && onSaveEdit) {
      e.preventDefault();
      if (isSaving) return;
      onSaveEdit(editingCompany._id, {
        name: formValues.name,
        description: formValues.description,
        position: formValues.position,
        recruitmentType: formValues.recruitmentType || null,
        ctc: formValues.ctc === "" ? null : formValues.ctc,
        jobLocation: formValues.jobLocation.trim() || null,
        tenth: formValues.tenth,
        twelfth: formValues.twelfth === "" ? null : formValues.twelfth,
        diploma: formValues.diploma === "" ? null : formValues.diploma,
        cgpa: formValues.cgpa,
        historyofArrears: formValues.historyofArrears,
        currentArrears: formValues.currentArrears,
        interviewDate: formValues.interviewDate,
        rounds: formValues.rounds,
      });
      return;
    }
    handleSubmit(e);
  };

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <h2>{isEditMode ? `Edit Company — ${editingCompany.name}` : "Add New Company"}</h2>
          <button
            type="button"
            className="admin-modal-close"
            onClick={handleClose}
            disabled={isSaving}
            aria-label="Close company form"
          >
            <FaTimes />
          </button>
        </div>
        <form onSubmit={onFormSubmit} className="admin-company-form">
          <div className="admin-form-section">
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label htmlFor="name">Company Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  className="admin-form-input"
                  placeholder="Enter company name"
                  value={formValues.name}
                  onChange={handleChange("name")}
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="recruitmentType">Recruitment Type</label>
                <input type="hidden" name="recruitmentType" value={formValues.recruitmentType} />
                <CustomDropdown
                  id="recruitmentType"
                  fullWidth
                  height="42px"
                  value={formValues.recruitmentType}
                  onChange={(val) =>
                    setFormValues((prev) => {
                      if (!isEditMode && val === "Off Campus") {
                        return {
                          ...prev,
                          recruitmentType: val,
                          tenth: "0",
                          twelfth: "0",
                          diploma: "0",
                          cgpa: "0",
                          historyofArrears: "0",
                          currentArrears: "0",
                        };
                      }
                      return { ...prev, recruitmentType: val };
                    })
                  }
                  options={[
                    { value: "On Campus", label: "On Campus" },
                    { value: "Off Campus", label: "Off Campus" },
                  ]}
                />
              </div>
            </div>

            <div className="admin-form-row">
              <div className="admin-form-group">
                <label htmlFor="description">Description</label>
                <input
                  type="text"
                  id="description"
                  name="description"
                  required
                  className="admin-form-input"
                  placeholder="Enter job description"
                  value={formValues.description}
                  onChange={handleChange("description")}
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="position">Position Recruiting</label>
                <input
                  type="text"
                  id="position"
                  name="position"
                  required
                  className="admin-form-input"
                  placeholder="Enter position"
                  value={formValues.position}
                  onChange={handleChange("position")}
                />
              </div>
            </div>

            <div className="admin-form-row">
              <div className="admin-form-group">
                <label htmlFor="ctc">Annual CTC in LPA (Optional)</label>
                <input
                  type="number"
                  id="ctc"
                  name="ctc"
                  min="0"
                  step="0.01"
                  className="admin-form-input"
                  placeholder="e.g. 4.05, 6.5, 12"
                  value={formValues.ctc}
                  onChange={handleChange("ctc")}
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="jobLocation">Job Location (Optional)</label>
                <input
                  type="text"
                  id="jobLocation"
                  name="jobLocation"
                  className="admin-form-input"
                  placeholder="e.g. Chennai, Madurai, Bengaluru"
                  value={formValues.jobLocation}
                  onChange={handleChange("jobLocation")}
                />
              </div>
            </div>

            <div className="admin-form-section">
              <h3>Academic Requirements</h3>
              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label htmlFor="tenth">10th Percentage</label>
                  <input
                    type="number"
                    id="tenth"
                    name="tenth"
                    min="0"
                    max="100"
                    step="0.01"
                    required
                    className="admin-form-input"
                    placeholder="Enter 10th percentage"
                    value={formValues.tenth}
                    onChange={handleChange("tenth")}
                  />
                </div>

                <div className="admin-form-group">
                  <label htmlFor="twelfth">12th Percentage</label>
                  <input
                    type="number"
                    id="twelfth"
                    name="twelfth"
                    min="0"
                    max="100"
                    step="0.01"
                    required={!isEditMode}
                    className="admin-form-input"
                    placeholder="Enter 12th percentage"
                    value={formValues.twelfth}
                    onChange={handleChange("twelfth")}
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label htmlFor="diploma">Diploma Percentage</label>
                  <input
                    type="number"
                    id="diploma"
                    name="diploma"
                    min="0"
                    max="100"
                    step="0.01"
                    className="admin-form-input"
                    placeholder="Enter diploma percentage"
                    value={formValues.diploma}
                    onChange={handleChange("diploma")}
                  />
                </div>

                <div className="admin-form-group">
                  <label htmlFor="cgpa">CGPA</label>
                  <input
                    type="number"
                    id="cgpa"
                    name="cgpa"
                    min="0"
                    max="10"
                    step="0.01"
                    required
                    className="admin-form-input"
                    placeholder="Enter CGPA"
                    value={formValues.cgpa}
                    onChange={handleChange("cgpa")}
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label htmlFor="historyArrears">History of Arrears</label>
                  <input
                    type="text"
                    id="historyArrears"
                    name="historyArrears"
                    className="admin-form-input"
                    placeholder="Enter history of arrears"
                    value={formValues.historyofArrears}
                    onChange={handleChange("historyofArrears")}
                  />
                </div>

                <div className="admin-form-group">
                  <label htmlFor="currentArrears">Current Arrears</label>
                  <input
                    type="text"
                    id="currentArrears"
                    name="currentArrears"
                    className="admin-form-input"
                    placeholder="Enter current arrears"
                    value={formValues.currentArrears}
                    onChange={handleChange("currentArrears")}
                  />
                </div>
              </div>

              {/* Placement Inclusion Section (Create mode only) */}
              {!isEditMode && (
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label htmlFor="includePlaced">Include Already Placed Students?</label>
                    <input type="hidden" name="includePlaced" value={includePlaced} />
                    <CustomDropdown
                      id="includePlaced"
                      fullWidth
                      height="42px"
                      value={includePlaced}
                      onChange={(val) => setIncludePlaced(val)}
                      options={[
                        { value: "no", label: "No" },
                        { value: "yes", label: "Yes" },
                      ]}
                    />
                  </div>

                  {includePlaced === "yes" && (
                    <div className="admin-form-group" style={{ gridColumn: "span 2" }}>
                      <label>Allow Students Placed In:</label>
                      <div className="company-selection-container">
                        <div className="company-selection-search">
                          <input
                            type="text"
                            placeholder="Search companies..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>

                        <div className="company-selection-controls">
                          <span>{selectedCompanies.length} companies selected</span>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button
                              type="button"
                              className="selection-toggle-btn"
                              onClick={() => setSelectedCompanies(companies.map((c) => c._id))}
                            >
                              Select All
                            </button>
                            <button
                              type="button"
                              className="selection-toggle-btn"
                              onClick={() => setSelectedCompanies([])}
                            >
                              Deselect
                            </button>
                          </div>
                        </div>

                        <div className="company-chips-grid">
                          {companies
                            .filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
                            .map((company) => (
                              <div
                                key={company._id}
                                className={`company-chip ${selectedCompanies.includes(company._id) ? "selected" : ""}`}
                                onClick={() => {
                                  setSelectedCompanies((prev) =>
                                    prev.includes(company._id)
                                      ? prev.filter((id) => id !== company._id)
                                      : [...prev, company._id]
                                  );
                                }}
                              >
                                <span>{company.name}</span>
                              </div>
                            ))}
                        </div>

                        {selectedCompanies.map((id) => (
                          <input key={id} type="hidden" name="allowedCompanies" value={id} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label htmlFor="interviewDate">Date of Interview</label>
                  <input
                    type="date"
                    id="interviewDate"
                    name="interviewDate"
                    required
                    className="admin-form-input"
                    value={formValues.interviewDate}
                    onChange={handleChange("interviewDate")}
                  />
                </div>

                <div className="admin-form-group">
                  <label htmlFor="rounds">Number of Rounds</label>
                  <input
                    type="number"
                    id="rounds"
                    name="rounds"
                    min="1"
                    max="10"
                    required
                    className="admin-form-input"
                    placeholder="Enter number of rounds"
                    value={formValues.rounds}
                    onChange={handleChange("rounds")}
                  />
                </div>
              </div>
            </div>

            <div className="admin-form-actions">
              <button type="submit" className="admin-submit-button" disabled={isSaving}>
                {isEditMode ? (isSaving ? "Saving..." : "Save Changes") : "Next"}
              </button>
              <button
                type="button"
                className="admin-cancel-button"
                onClick={handleClose}
                disabled={isSaving}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCompanyForm;
