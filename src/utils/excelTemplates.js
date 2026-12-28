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
