import React from "react";
import { Link } from "react-router-dom";
import {
  FaBuilding,
  FaCode,
  FaSignOutAlt,
  FaUsers
} from "react-icons/fa";

const StudentNavbar = ({
  batch,
  handleLogout
}) => {
  return (
    <div className="admin-navbar">
      <div className="batch-info">
        <FaUsers className="admin-nav-icon" />
        <span className="batch-label">
          {batch
            ? `Batch ${batch.startYear}-${batch.endYear}`
            : "Students Management"}
        </span>
      </div>
      <Link
        to="/admin/companies"
        className="admin-nav-button manage-companies"
      >
        <FaBuilding className="admin-nav-icon" />
        Manage Companies
      </Link>
      <Link
        to="/admin/technical-profiles"
        className="admin-nav-button manage-companies"
      >
        <FaCode className="admin-nav-icon" />
        Technical Profiles
      </Link>
      <button className="admin-nav-button logout" onClick={handleLogout}>
        <FaSignOutAlt className="admin-nav-icon" />
        Logout
      </button>
    </div>
  );
};

export default StudentNavbar;
