import * as XLSX from "xlsx";

/**
 * Exact column order matching backend controllers/StudentController.js uploadExcel (r[0]..r[17]).
 * Text-format hint marks columns stored as text cells in Excel to prevent precision loss.
 */
export const STUDENT_IMPORT_COLUMNS = [
  { index: 0, heading: "S. No.", field: null, required: false },
  { index: 1, heading: "Register Number", field: "studentRegisterNumber", required: true, textFormat: true },
  { index: 2, heading: "Student Name", field: "studentName", required: true },
  { index: 3, heading: "Degree", field: "studentDegree", required: true },
  { index: 4, heading: "Branch", field: "studentBranch", required: true },
  { index: 5, heading: "Gender", field: "studentGender", required: true, enum: ["Male", "Female", "Other"] },
  { index: 6, heading: "Date of Birth", field: "studentDOB", required: false, hint: "DD-MM-YYYY" },
  { index: 7, heading: "10th Percentage", field: "studentTenthPercentage", required: true },
  { index: 8, heading: "12th Percentage", field: "studentTwelthPercentage", required: false },
  { index: 9, heading: "Diploma Percentage", field: "studentDiploma", required: false },
  { index: 10, heading: "UG CGPA", field: "studentUGCGPA", required: true },
  { index: 11, heading: "Current Arrears", field: "studentCurrentArrears", required: true },
  { index: 12, heading: "Mobile Number", field: "studentMobileNumber", required: true, textFormat: true },
  { index: 13, heading: "Email ID", field: "studentEmailID", required: true },
  { index: 14, heading: "College Name", field: "studentCollegeName", required: true },
  { index: 15, heading: "Graduation Year", field: "studentGraduationYear", required: true },
  { index: 16, heading: "History of Arrears", field: "studentHistoryOfArrears", required: true },
  { index: 17, heading: "Placement Interest", field: "studentPlacementInterest", required: true },
];

/**
 * Generates and downloads a blank backend-compatible Student_Import_Template.xlsx.
 * Header row only — contains zero real student personal data.
 */
export function downloadStudentImportTemplate() {
  const headers = STUDENT_IMPORT_COLUMNS.map((c) => c.heading);
  const ws = XLSX.utils.aoa_to_sheet([headers]);

  // Set column widths & mark Register Number / Mobile Number / DOB columns as text format
  ws["!cols"] = STUDENT_IMPORT_COLUMNS.map((c) => ({
    wch: Math.max(14, c.heading.length + 4),
    z: c.textFormat || c.field === "studentDOB" ? "@" : undefined,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Students");
  XLSX.writeFile(wb, "Student_Import_Template.xlsx");
}

/**
 * Parses and validates a student import Excel file client-side for preview (zero DB writes).
 * Supports both single-sheet templates and legacy 2-sheet workbooks (prefers sheet[1] if present with data).
 */
export async function parseStudentBatchExcel(file, expectedGradYear = "") {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  let sheetName = wb.SheetNames[0];
  if (wb.SheetNames.length > 1) {
    const secondRows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[1]], { header: 1 });
    if (secondRows.length > 1) sheetName = wb.SheetNames[1];
  }

  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
  if (!rows || rows.length <= 1) {
    return {
      totalRecords: 0,
      validCount: 0,
      invalidCount: 0,
      duplicates: [],
      errors: ["Excel file contains no student data rows."],
      previewRows: [],
    };
  }

  const seenReg = new Set();
  const duplicates = [];
  const errors = [];
  const previewRows = [];
  let validCount = 0;
  let invalidCount = 0;

  rows.slice(1).forEach((r, idx) => {
    const rowNum = idx + 2;
    if (!r || r.every((cell) => cell === null || cell === undefined || String(cell).trim() === "")) {
      return;
    }

    const regRaw = r[1] !== undefined && r[1] !== null ? String(r[1]).trim() : "";
    const name = r[2] !== undefined && r[2] !== null ? String(r[2]).trim() : "";
    const degree = r[3] !== undefined && r[3] !== null ? String(r[3]).trim() : "";
    const branch = r[4] !== undefined && r[4] !== null ? String(r[4]).trim() : "";
    const gender = r[5] !== undefined && r[5] !== null ? String(r[5]).trim() : "";
    const tenth = r[7];
    const cgpa = r[10];
    const mobile = r[12] !== undefined && r[12] !== null ? String(r[12]).trim() : "";
    const email = r[13] !== undefined && r[13] !== null ? String(r[13]).trim() : "";
    const college = r[14] !== undefined && r[14] !== null ? String(r[14]).trim() : "";
    const gradYear = r[15] !== undefined && r[15] !== null ? String(r[15]).trim() : "";
    const interest = r[17] !== undefined && r[17] !== null ? String(r[17]).trim() : "";

    const rowIssues = [];
    if (!regRaw || !/^\d+$/.test(regRaw)) rowIssues.push("Invalid register number");
    if (!name) rowIssues.push("Missing name");
    if (!degree || !branch) rowIssues.push("Missing degree/branch");
    if (!["Male", "Female", "Other"].includes(gender)) rowIssues.push("Invalid gender");
    const tenthNum = Number(tenth);
    if (tenth === undefined || tenth === "" || Number.isNaN(tenthNum) || tenthNum < 0 || tenthNum > 100) {
      rowIssues.push("Invalid 10th %");
    }
    const cgpaNum = Number(cgpa);
    if (cgpa === undefined || cgpa === "" || Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      rowIssues.push("Invalid CGPA");
    }
    if (!mobile || !/^\d+$/.test(mobile)) rowIssues.push("Invalid mobile");
    if (!email || !email.includes("@")) rowIssues.push("Invalid email");
    if (!college) rowIssues.push("Missing college");
    if (!gradYear || !/^\d{4}$/.test(gradYear)) {
      rowIssues.push("Invalid graduation year");
    } else if (expectedGradYear && gradYear !== String(expectedGradYear)) {
      rowIssues.push(`Grad year (${gradYear}) ≠ ${expectedGradYear}`);
    }
    if (!interest) rowIssues.push("Missing placement interest");

    if (regRaw) {
      if (seenReg.has(regRaw)) {
        duplicates.push({ row: rowNum, regNo: regRaw, name });
        rowIssues.push("Duplicate register number");
      } else {
        seenReg.add(regRaw);
      }
    }

    if (rowIssues.length > 0) {
      invalidCount += 1;
      if (errors.length < 10) {
        errors.push(`Row ${rowNum}: ${rowIssues.join(", ")}`);
      }
    } else {
      validCount += 1;
    }

    if (previewRows.length < 5) {
      previewRows.push({
        row: rowNum,
        regNo: regRaw || "—",
        name: name || "—",
        branch: branch || "—",
        cgpa: cgpa ?? "—",
        valid: rowIssues.length === 0,
      });
    }
  });

  return {
    sheetName,
    totalRecords: validCount + invalidCount,
    validCount,
    invalidCount,
    duplicates,
    errors,
    previewRows,
  };
}
