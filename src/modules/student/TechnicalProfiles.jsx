import React, { useEffect, useState } from "react";
import axios from "axios";
import StudentLayout from "./StudentLayout";
import TechnicalAnalyticsView from "../../components/TechnicalAnalyticsView";
import { API_BASE_URL } from "../../config/api";

const API_BASE = `${API_BASE_URL}/api/student-portal`;

const TechnicalProfiles = () => {
  const [links, setLinks] = useState({ leetcode: "", github: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLinks = async () => {
      const token = localStorage.getItem("studentToken");
      if (!token) return;
      try {
        const res = await axios.get(`${API_BASE}/technical-profiles`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLinks({
          leetcode: res.data?.leetcode || "",
          github: res.data?.github || "",
        });
      } catch (err) {
        console.error("Technical profiles load error:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem("studentToken");
          window.location.href = "/";
        }
      } finally {
        setLoading(false);
      }
    };
    loadLinks();
  }, []);

  if (loading) {
    return (
      <StudentLayout>
        <div className="student-loading">
          <div className="student-spinner"></div>
          <p>Loading technical profiles...</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="sp-sections">
        <TechnicalAnalyticsView
          apiBase={API_BASE}
          getHeaders={() => ({
            Authorization: `Bearer ${localStorage.getItem("studentToken") || ""}`,
          })}
          initialLinks={links}
          onLinksSaved={(updated) => setLinks(updated)}
          studentContextKey="self"
          allowEdit
        />
      </div>
    </StudentLayout>
  );
};

export default TechnicalProfiles;
