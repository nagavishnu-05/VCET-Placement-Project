import * as XLSX from "xlsx";

const findColumnIndex = (headers, candidates) => {
  const normalized = headers.map((h) =>
    String(h ?? "")
      .trim()
      .toLowerCase()
      .replace(/[._\s]+/g, " ")
  );
  for (const cand of candidates) {
    const idx = normalized.findIndex((h) => h === cand || h.includes(cand));
    if (idx !== -1) return idx;
  }
  return -1;
};

export function downloadShortlistTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([["Register Number"], ["913123104001"]]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template");
  XLSX.writeFile(wb, "placement_import_template.xlsx");
}

export async function parseRegisterNumbersFromFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw new Error("Spreadsheet has no sheets.");

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (!rows.length) throw new Error("Spreadsheet is empty.");

  const headerIdx = findColumnIndex(rows[0], ["register number", "register no", "reg no", "reg number"]);
  if (headerIdx === -1) {
    throw new Error('Could not find a "Register Number" column heading in the first row.');
  }

  return rows
    .slice(1)
    .map((r) => r[headerIdx])
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== "");
}

/**
 * Automatically detects whether the uploaded Excel file contains an optional
 * "Result" (or "Status") column. Never requires the user to choose an import method.
 */
export async function parseUnifiedExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw new Error("Spreadsheet has no sheets.");

  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (!rawRows.length) throw new Error("Spreadsheet is empty.");

  const regIdx = findColumnIndex(rawRows[0], ["register number", "register no", "reg no", "reg number"]);
  if (regIdx === -1) {
    throw new Error('Could not find a "Register Number" column heading in the first row.');
  }

  const resIdx = findColumnIndex(rawRows[0], ["result", "status"]);
  const hasResultColumn = resIdx !== -1;

  const dataRows = rawRows
    .slice(1)
    .filter((r) => r[regIdx] !== null && r[regIdx] !== undefined && String(r[regIdx]).trim() !== "");

  return {
    hasResultColumn,
    method: hasResultColumn ? "explicit" : "selected_only",
    registerNumbers: dataRows.map((r) => r[regIdx]),
    rows: dataRows.map((r) => ({
      registerNumber: r[regIdx],
      result: hasResultColumn ? r[resIdx] : "Selected",
    })),
  };
}

const STUDENT_HEADER_MAP = [
  { field: "studentName", aliases: ["student name", "name"] },
  { field: "studentEmailID", aliases: ["email", "email id", "student email"] },
  { field: "studentMobileNumber", aliases: ["mobile number", "mobile", "phone", "phone number"] },
  { field: "studentTenthPercentage", aliases: ["10th %", "10th", "tenth", "tenth percentage", "10th percentage"] },
  { field: "studentTwelthPercentage", aliases: ["12th %", "12th", "twelfth", "twelth", "twelfth percentage", "12th percentage"] },
  { field: "studentDiploma", aliases: ["diploma %", "diploma", "diploma percentage"] },
  { field: "studentUGCGPA", aliases: ["ug cgpa", "cgpa"] },
  { field: "studentCurrentArrears", aliases: ["current arrears", "current arrear", "standing arrears"] },
  { field: "studentHistoryOfArrears", aliases: ["history of arrears", "history arrears", "hoa"] },
  { field: "studentPlacementInterest", aliases: ["placement interest", "interest"] },
  {
    field: "technicalProfiles.leetcode",
    aliases: [
      "leetcode",
      "leetcode url",
      "leetcode link",
      "leetcode profile",
      "leetcode profile url",
      "leetcode username",
      "lc url",
      "lc link",
      "lc username",
    ],
  },
  {
    field: "technicalProfiles.github",
    aliases: [
      "github",
      "github url",
      "github link",
      "github profile",
      "github profile url",
      "github username",
      "gh url",
      "gh link",
      "gh username",
    ],
  },
];

export function downloadStudentUpdateTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ["Register Number", "UG CGPA", "Current Arrears", "History of Arrears"],
    ["913123104001", 8.25, 0, 0],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "StudentUpdates");
  XLSX.writeFile(wb, "student_semester_update_template.xlsx");
}

export function downloadTechnicalProfileUpdateTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ["Register Number", "LeetCode Profile", "GitHub Profile"],
    ["913123104001", "https://leetcode.com/u/username/", "https://github.com/username"],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "TechnicalProfiles");
  XLSX.writeFile(wb, "student_technical_profiles_template.xlsx");
}

export async function parseStudentUpdatesFromFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw new Error("Spreadsheet has no sheets.");

  const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (!rawRows.length) throw new Error("Spreadsheet is empty.");

  const headers = rawRows[0];
  const regIdx = findColumnIndex(headers, ["register number", "register no", "reg no", "reg number"]);
  if (regIdx === -1) {
    throw new Error('Could not find a "Register Number" column heading in the first row.');
  }

  const normalizedHeaders = headers.map((h) =>
    String(h ?? "")
      .trim()
      .toLowerCase()
      .replace(/[._\s]+/g, " ")
  );

  const matchedColumns = [];
  for (const mapping of STUDENT_HEADER_MAP) {
    const idx = normalizedHeaders.findIndex((h) =>
      mapping.aliases.some((alias) => h === alias || h === alias.replace(/[._\s]+/g, " "))
    );
    if (idx !== -1 && idx !== regIdx) {
      matchedColumns.push({ field: mapping.field, idx, heading: headers[idx] });
    }
  }

  if (matchedColumns.length === 0) {
    throw new Error(
      "No supported update columns found. Include at least one column such as UG CGPA, Current Arrears, History of Arrears, Email, Mobile Number, Placement Interest, LeetCode Profile, or GitHub Profile."
    );
  }

  const rows = rawRows
    .slice(1)
    .filter((r) => r[regIdx] !== null && r[regIdx] !== undefined && String(r[regIdx]).trim() !== "")
    .map((r) => {
      const updates = {};
      for (const col of matchedColumns) {
        const val = r[col.idx];
        // Keep numeric 0 intact; skip strictly empty cells
        if (val !== null && val !== undefined && String(val).trim() !== "") {
          updates[col.field] = val;
        }
      }
      return { registerNumber: r[regIdx], updates };
    });

  return {
    rows,
    detectedColumns: matchedColumns.map((c) => c.heading),
  };
}
