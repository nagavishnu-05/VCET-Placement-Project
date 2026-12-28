import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import axios from "axios";

import CollegeHeader from "../Companies/components/CollegeHeader";
import StudentNavbar from "./components/StudentNavbar";
import StudentTable from "./components/StudentTable";
import StudentRoundsModal from "./components/StudentRoundsModal";
import StudentBulkUpdateModal from "./components/StudentBulkUpdateModal";
import StudentExportModal from "./components/StudentExportModal";
import StudentDetailsPopup from "../components/StudentDetailsPopup";
import Loader from "../../components/Loader";
import { API_BASE_URL, getAdminAuthHeaders, clearAdminSession } from "../../config/api";
import { sanitizeExportRow } from "../../utils/excelExportSafety";

import "../../styles/ManageStudents.css";

const ManageStudents = () => {
  const location = useLocation();
  const batch = location.state?.batch;
  const year =
    localStorage.getItem("selectedYear") || location.state?.batch?.endYear;
  const batchStartYear = location.state?.batch?.startYear || Number(year) - 4;
  const overallExportFileName = `${String(batchStartYear).slice(-2)}-${String(year).slice(-2)}-Overall-Placement-Stats.xlsx`;

  const [showRoundDetails, setShowRoundDetails] = useState(false);
  const [detailStudent, setDetailStudent] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [placedStudentIds, setPlacedStudentIds] = useState(new Set());
  const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [studentInformationsDetail, setStudentInformationDetail] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOffers, setSelectedOffers] = useState({});
  const [studentView, setStudentView] = useState({
    studentId: "",
    companies: [],
  });
  const [isLoading, setIsLoading] = useState(false); // Added Loading State
  const activeRoundsRequestRef = useRef(0);

  const handleLogout = () => {
    clearAdminSession();
    window.location.href = "/";
  };

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const [studentsRes, summaryRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/student/getStudentInfo?year=${year}`),
        axios
          .get(`${API_BASE_URL}/api/shortlist/analytics-summary?year=${year}`, {
            headers: getAdminAuthHeaders(),
          })
          .catch(() => ({ data: null })),
      ]);
      setStudentInformationDetail(studentsRes.data);
      if (Array.isArray(summaryRes?.data?.placedStudentIds)) {
        setPlacedStudentIds(new Set(summaryRes.data.placedStudentIds.map(String)));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Student Info
  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/company/ShowAllcompanies?year=${year}`
        );
        setCompanies(res.data);
        console.log("✅ Companies fetched:", res.data);
      } catch (error) {
        console.error("❌ Error fetching companies:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [year]);

  useEffect(() => {
    if (studentView && Object.keys(studentView).length > 0) {
      console.log("✅ Updated studentView:", studentView);
    }
  }, [studentView]);

  const calculateFinalStatus = (rounds, company) => {
    if (!rounds || !company) return "Rejected";

    const companyRounds = rounds[company._id];
    if (!companyRounds) return "Rejected";

    const allRoundsSelected = Object.entries(companyRounds)
      .filter(([key]) => key !== "role")
      .every(([, status]) => status === "selected");

    return allRoundsSelected ? "Selected" : "Rejected";
  };

  // Updated to include Final Company check
  const handleViewRounds = async (student) => {
    if (!student?._id) return;
    const requestId = ++activeRoundsRequestRef.current;

    setStudentView({
      studentName: student.studentName,
      studentRegisterNumber: student.studentRegisterNumber,
      studentId: student._id,
      companies: [],
    });
    setIsLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/shortlist/${student._id}/companies-rounds?year=${year}`
      );
      if (requestId !== activeRoundsRequestRef.current) return;

      const companiesData = res.data.companies || [];

      const combinedData = {
        ...res.data,
        studentName: student.studentName,
        studentRegisterNumber: student.studentRegisterNumber,
        studentId: student._id,
        companies: companiesData,
      };

      setStudentView(combinedData);

      // Fetch Final Company Selection if exists
      try {
        const finalCompanyRes = await axios.get(
          `${API_BASE_URL}/api/finalcompany/getstudent-individual-final-company/${student._id}?year=${year}`
        );

        if (requestId !== activeRoundsRequestRef.current) return;
        if (finalCompanyRes.data && finalCompanyRes.data.companyId) {
          setSelectedOffers((prev) => ({
            ...prev,
            [student._id]: finalCompanyRes.data.companyId._id,
          }));
        } else {
          setSelectedOffers((prev) => ({
            ...prev,
            [student._id]: "",
          }));
        }
      } catch (finalErr) {
        console.log("No final company set yet or error fetching:", finalErr);
        setSelectedOffers((prev) => ({
          ...prev,
          [student._id]: "",
        }));
      }

      setShowRoundDetails(true);
    } catch (err) {
      console.error("Error fetching student rounds:", err);
      toast.error("Failed to load student rounds. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const getSelectedCompanies = (companiesData = []) => {
    if (!Array.isArray(companiesData)) return [];

    return companiesData
      .filter((companyData) => companyData && companyData.companyId)
      .map((companyData) => {
        const company = companies.find(
          (c) => c && c._id === companyData.companyId
        );
        if (!company || !company.name) return null;

        const finalResult = companyData.finalResult;
        if (finalResult === true || finalResult === "Selected") {
          return {
            companyId: companyData.companyId,
            companyName: company.name,
          };
        }
        return null;
      })
      .filter(Boolean);
  };

  const handleOfferSelection = async (studentId, companyId) => {
    setIsLoading(true);
    try {
      const company = companies.find((c) => c._id === companyId);
      const companyName = company ? company.name : "the company";

      await axios.post(
        `${API_BASE_URL}/api/finalcompany/set-company-as-final?year=${year}`,
        {
          studentId: studentId,
          companyId: companyId,
        },
        { headers: getAdminAuthHeaders() }
      );

      setSelectedOffers((prev) => ({
        ...prev,
        [studentId]: companyId,
      }));

      toast(`Offer Updated to ${companyName}`, {
        position: "top-right",
        autoClose: 3000,
        type: "success",
      });
    } catch (error) {
      console.error("Error saving offer selection:", error);
      toast("Failed to save offer selection.", { type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  // --- UPDATED EXPORT FUNCTION (Dynamic Columns) ---
  const handleExportStudentRounds = async (student) => {
    if (!student || !student._id) {
      toast.error("Invalid Student Selected");
      return;
    }

    setIsLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/shortlist/${student._id}/companies-rounds?year=${year}`
      );

      const apiData = res.data;
      if (!apiData || !apiData.companies || apiData.companies.length === 0) {
        toast.warn("No company round details found for this student.");
        setIsLoading(false);
        return;
      }

      // 1. Calculate Maximum Rounds dynamically
      let maxRounds = 0;
      apiData.companies.forEach((comp) => {
        if (comp.rounds) {
          const roundCount = Object.keys(comp.rounds).length;
          if (roundCount > maxRounds) maxRounds = roundCount;
        }
      });

      // 2. Build enriched rows with formula-injection protection
      const selectedCompanyId = selectedOffers[String(student._id)] || null;
      const exportRows = apiData.companies.map((comp) => {
        const matchedMeta = companies.find((c) => String(c._id) === String(comp.companyId)) || {};
        const row = {
          "Company Name": comp.companyName || matchedMeta.name || "Unknown",
          Position: comp.position || matchedMeta.position || "",
          "Recruitment Type": comp.recruitmentType || matchedMeta.recruitmentType || "On Campus",
          CTC: comp.ctc || matchedMeta.ctc || "",
          "Job Location": comp.jobLocation || matchedMeta.jobLocation || "",
          "Interview Date": comp.interviewDate || matchedMeta.interviewDate || "",
        };

        for (let i = 1; i <= maxRounds; i++) {
          const roundKey = `round${i}`;
          let status = "";

          if (comp.rounds && Object.prototype.hasOwnProperty.call(comp.rounds, roundKey)) {
            status = comp.rounds[roundKey] === true ? "Selected" : "Rejected";
          }

          row[`Round ${i}`] = status;
        }

        row["Final Status"] =
          comp.finalResult === true ? "Selected" : "Rejected";
        row["Role / Outcome"] = comp.studentRole || "";
        row["Selected Offer"] =
          selectedCompanyId && String(selectedCompanyId) === String(comp.companyId) ? "Yes" : "No";

        return sanitizeExportRow(row);
      });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Student Companies Report");

      XLSX.writeFile(
        wb,
        `${student.studentRegisterNumber}_${student.studentName}_Report.xlsx`
      );

      toast.success("Excel exported successfully!");
    } catch (error) {
      console.error("Error exporting student rounds:", error);
      toast.error("Failed to export excel data.");
    } finally {
      setIsLoading(false);
    }
  };

  const getFilteredStudentIds = () => {
    return new Set(
      studentInformationsDetail
        .filter((student) => {
          if (statusFilter !== "ALL") {
            const isInterested =
              String(student.studentPlacementInterest || "").trim().toLowerCase() === "yes";
            const isPlaced = placedStudentIds.has(String(student._id));

            if (statusFilter === "PLACED" && !isPlaced) return false;
            if (statusFilter === "UNPLACED" && !(isInterested && !isPlaced)) return false;
            if (statusFilter === "NOT_INTERESTED" && isInterested) return false;
          }

          if (!searchQuery) return true;
          const query = searchQuery.toLowerCase();
          return (
            String(student.studentName || "").toLowerCase().includes(query) ||
            String(student.studentRegisterNumber ?? "").toLowerCase().includes(query)
          );
        })
        .map((s) => String(s._id))
    );
  };

  // --- SINGLE-REQUEST BATCH EXPORT WITH CUSTOM COLUMNS & FILTER SCOPE ---
  const handleExportAllStudents = () => {
    if (!studentInformationsDetail || studentInformationsDetail.length === 0) {
      toast.warn("No students found to export.");
      return;
    }
    setShowExportModal(true);
  };

  const handleConfirmBatchExport = async ({ reportType, scope }) => {
    setIsExportingBatch(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/shortlist/batch-export-data?year=${year}`,
        { headers: getAdminAuthHeaders() }
      );

      const payload = res.data || {};
      const batchCompanies = payload.companies || [];
      let batchStudents = payload.students || [];

      if (scope === "filtered") {
        const allowedIds = getFilteredStudentIds();
        batchStudents = batchStudents.filter((s) => allowedIds.has(String(s._id)));
      }

      batchStudents.sort((a, b) =>
        String(a.studentRegisterNumber ?? "").localeCompare(
          String(b.studentRegisterNumber ?? ""),
          undefined,
          { numeric: true }
        )
      );

      if (batchStudents.length === 0) {
        toast.warn("No students match the selected export scope.");
        return;
      }

      let exportRows = [];
      let sheetName = "Export";
      let fileTag = reportType;

      if (reportType === "academic") {
        sheetName = "Academic Details";
        fileTag = "Academic-Details";
        exportRows = batchStudents.map((stu) =>
          sanitizeExportRow({
            "Register Number": stu.studentRegisterNumber,
            "Student Name": stu.studentName,
            "10th %": stu.studentTenthPercentage,
            "12th %": stu.studentTwelthPercentage,
            "Diploma %": stu.studentDiploma,
            "Current CGPA": stu.studentUGCGPA,
            "Current Arrears": stu.studentCurrentArrears,
            "History of Arrears": stu.studentHistoryOfArrears,
          })
        );
      } else if (reportType === "placement") {
        sheetName = "Placement Details";
        fileTag = "Placement-Details";
        exportRows = batchStudents.map((stu) =>
          sanitizeExportRow({
            "Register Number": stu.studentRegisterNumber,
            "Student Name": stu.studentName,
            "Placement Interest": stu.studentPlacementInterest,
            "Placement Status": stu.placementStatus,
            "Offers Received": stu.offersCount,
            "Selected Company": stu.selectedCompany,
            Position: stu.selectedPosition || "",
            "Recruitment Type": stu.selectedRecruitmentType || "",
            "Selected CTC (LPA)": stu.selectedCtc || "",
            "Job Location": stu.selectedJobLocation || "",
          })
        );
      } else if (reportType === "company_rounds") {
        sheetName = "Company Round Results";
        fileTag = "Company-Round-Results";
        const maxRounds = batchCompanies.reduce((m, c) => Math.max(m, c.rounds || 0), 0);
        batchStudents.forEach((stu) => {
          batchCompanies.forEach((comp) => {
            const summary = stu.companySummaries?.[comp._id];
            if (!summary) return;
            const row = {
              "Register Number": stu.studentRegisterNumber,
              "Student Name": stu.studentName,
              Company: comp.name,
              Position: comp.position || "",
            };
            for (let i = 1; i <= maxRounds; i++) {
              const rKey = `round${i}`;
              if (i > (comp.rounds || 0)) {
                row[`Round ${i}`] = "";
              } else if (summary.rounds && Object.prototype.hasOwnProperty.call(summary.rounds, rKey)) {
                const v = summary.rounds[rKey];
                row[`Round ${i}`] = v === true || v === "selected" ? "Selected" : v === false || v === "rejected" ? "Rejected" : "Pending";
              } else {
                row[`Round ${i}`] = "";
              }
            }
            row["Final Status"] = summary.finalResult ? "Selected" : "Rejected";
            row["Outcome Role"] = summary.studentRole || "";
            row["Selected Offer"] = stu.selectedCompanyId && String(stu.selectedCompanyId) === String(comp._id) ? "Yes" : "No";
            exportRows.push(sanitizeExportRow(row));
          });
        });
      } else if (reportType === "technical") {
        sheetName = "Technical Profiles";
        fileTag = "Technical-Profiles";
        exportRows = batchStudents.map((stu) => {
          const lc = stu.technicalStats?.leetcode || null;
          const gh = stu.technicalStats?.github || null;
          return sanitizeExportRow({
            "Register Number": stu.studentRegisterNumber,
            "Student Name": stu.studentName,
            "LeetCode Username": lc?.username || "",
            "LeetCode Profile URL": stu.technicalProfiles?.leetcode || "",
            "Total Problems Solved": lc?.totalSolved ?? "",
            Easy: lc?.easySolved ?? "",
            Medium: lc?.mediumSolved ?? "",
            Hard: lc?.hardSolved ?? "",
            "Contest Rating": lc?.contest?.rating ?? "",
            "Contests Attended": lc?.contest?.attendedCount ?? "",
            "Last Accepted Submission": lc?.consistency?.lastAcceptedIST || "",
            "GitHub Username": gh?.username || "",
            "GitHub Profile URL": stu.technicalProfiles?.github || "",
            "Public Repositories": gh?.publicRepos ?? "",
            Contributions: gh?.contributions?.totalContributions ?? "",
            "Last Public Push": gh?.lastPublicPushIST || "",
            "Last Synced Date": lc?.lastFetchedIST || gh?.lastFetchedIST || "",
          });
        });
      } else {
        sheetName = "Complete Student Details";
        fileTag = "Complete-Student-Details";
        exportRows = batchStudents.map((stu) =>
          sanitizeExportRow({
            "Register Number": stu.studentRegisterNumber,
            "Student Name": stu.studentName,
            Degree: stu.studentDegree,
            Branch: stu.studentBranch,
            Gender: stu.studentGender,
            "10th %": stu.studentTenthPercentage,
            "12th %": stu.studentTwelthPercentage,
            "Diploma %": stu.studentDiploma,
            "Current CGPA": stu.studentUGCGPA,
            "Current Arrears": stu.studentCurrentArrears,
            "History of Arrears": stu.studentHistoryOfArrears,
            Email: stu.studentEmailID,
            Mobile: stu.studentMobileNumber,
            "Placement Interest": stu.studentPlacementInterest,
            "Placement Status": stu.placementStatus,
            "Selected Company": stu.selectedCompany,
          })
        );
      }

      if (exportRows.length === 0) {
        toast.warn("No matching records found for the selected report.");
        return;
      }

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      const scopeSuffix = scope === "filtered" ? "-Filtered" : "";
      XLSX.writeFile(wb, `${String(batchStartYear).slice(-2)}-${String(year).slice(-2)}-${fileTag}${scopeSuffix}.xlsx`);

      setShowExportModal(false);
      toast.success(`Exported ${sheetName} (${batchStudents.length} student${batchStudents.length === 1 ? "" : "s"})!`);
    } catch (error) {
      console.error("Error exporting students:", error);
      toast.error(error.response?.data?.error || "Failed to export student data.");
    } finally {
      setIsExportingBatch(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-animation p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-1"></div>
        <div className="absolute top-40 -left-20 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-2"></div>
        <div className="absolute -bottom-40 left-40 w-80 h-80 bg-teal-400 rounded-full mix-blend-multiply filter blur-xl opacity-70 blob-3"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <CollegeHeader />

        <StudentNavbar
          batch={batch}
          handleLogout={handleLogout}
        />

        <div className="admin-dashboard-content">
          <ToastContainer />
          <StudentTable
            studentInformationsDetail={studentInformationsDetail}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            placedStudentIds={placedStudentIds}
            handleViewRounds={handleViewRounds}
            handleViewDetails={(student) => setDetailStudent(student)}
            handleExportStudentRounds={handleExportStudentRounds}
            handleExportAllStudents={handleExportAllStudents}
            onOpenBulkUpdate={() => setShowBulkUpdateModal(true)}
          />
        </div>

        <StudentRoundsModal
          showRoundDetails={showRoundDetails}
          setShowRoundDetails={setShowRoundDetails}
          companies={companies}
          selectedOffers={selectedOffers}
          handleOfferSelection={handleOfferSelection}
          calculateFinalStatus={calculateFinalStatus}
          studentView={studentView}
        />

        <StudentDetailsPopup
          isOpen={!!detailStudent}
          onClose={() => setDetailStudent(null)}
          studentId={detailStudent?._id || null}
          initialStudent={detailStudent}
          year={year}
          onViewCompanyRounds={(stu) => handleViewRounds(stu)}
          onStudentUpdated={(updated) => {
            setStudentInformationDetail((prev) =>
              prev.map((s) => (String(s._id) === String(updated._id) ? updated : s))
            );
            setDetailStudent(updated);
          }}
        />

        <StudentBulkUpdateModal
          isOpen={showBulkUpdateModal}
          onClose={() => setShowBulkUpdateModal(false)}
          year={year}
          onSuccess={() => fetchStudents()}
        />

        <StudentExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          onExport={handleConfirmBatchExport}
          totalCount={studentInformationsDetail.length}
          filteredCount={getFilteredStudentIds().size}
          isFiltered={statusFilter !== "ALL" || searchQuery.trim() !== ""}
          isExporting={isExportingBatch}
        />
      </div>
      {/* Added Loader UI */}
      {isLoading && <Loader message="Processing..." />}
    </div>
  );
};

export default ManageStudents;
