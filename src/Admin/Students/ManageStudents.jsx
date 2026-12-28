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
import StudentDetailsPopup from "../components/StudentDetailsPopup";
import Loader from "../../components/Loader";
import { API_BASE_URL, getAdminAuthHeaders, clearAdminSession } from "../../config/api";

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

      // 2. Build the Rows
      const exportRows = apiData.companies.map((comp) => {
        const row = {
          "Company Name": comp.companyName || "Unknown",
        };

        for (let i = 1; i <= maxRounds; i++) {
          const roundKey = `round${i}`;
          let status = "";

          if (comp.rounds && comp.rounds.hasOwnProperty(roundKey)) {
            status = comp.rounds[roundKey] === true ? "Selected" : "Rejected";
          }

          row[`Round ${i}`] = status;
        }

        row["Final Status"] =
          comp.finalResult === true ? "Selected" : "Rejected";

        return row;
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

  // --- UPDATED EXPORT ALL (Parallel Fetching + Dynamic Matrix) ---
  const handleExportAllStudents = async () => {
    if (!studentInformationsDetail || studentInformationsDetail.length === 0) {
      toast.warn("No students found to export.");
      return;
    }

    if (!companies || companies.length === 0) {
      toast.warn("No companies found to generate headers.");
      return;
    }

    setIsLoading(true);
    try {
      // 1. Fetch details for ALL students
      const allStudentPromises = studentInformationsDetail.map(
        async (student) => {
          try {
            const res = await axios.get(
              `https://vcetplacement.onrender.com/api/shortlist/${student._id}/companies-rounds?year=${year}`
            );
            return {
              student: student,
              studentCompanyData:
                res.data && res.data.companies ? res.data.companies : [],
            };
          } catch (err) {
            console.error(
              `Error fetching rounds for student ${student.studentRegisterNumber}`,
              err
            );
            return { student: student, studentCompanyData: [] };
          }
        }
      );

      const results = (await Promise.all(allStudentPromises)).sort((a, b) => {
        const registerA = String(a.student.studentRegisterNumber ?? "");
        const registerB = String(b.student.studentRegisterNumber ?? "");
        return registerA.localeCompare(registerB, undefined, { numeric: true });
      });

      // 2. Construct the Rows
      const exportRows = results.map(({ student, studentCompanyData }) => {
        const row = {
          "Student Register Number": student.studentRegisterNumber,
          "Student Name": student.studentName,
        };

        companies.forEach((globalCompany) => {
          const foundData = studentCompanyData.find(
            (sc) => sc.companyId === globalCompany._id
          );

          if (foundData) {
            // Calculate rounds cleared
            const roundsCleared = foundData.rounds ? Object.values(foundData.rounds).filter(status =>
              status === true ||
              status === "selected" ||
              status === "Accepted" ||
              status === "accepted"
            ).length : 0;

            row[globalCompany.name] = roundsCleared;
          } else {
            row[globalCompany.name] = "     -      ";
          }
        });

        return row;
      });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Overall Placement Status");

      XLSX.writeFile(wb, overallExportFileName);

      toast.success("Exported successfully!");
    } catch (error) {
      console.error("Error exporting all students:", error);
      toast.error("Failed to export data.");
    } finally {
      setIsLoading(false);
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
      </div>
      {/* Added Loader UI */}
      {isLoading && <Loader message="Processing..." />}
    </div>
  );
};

export default ManageStudents;
