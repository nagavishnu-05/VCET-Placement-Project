/**
 * Prevents spreadsheet formula injection (CSV/Excel CWE-1236) for user-entered strings.
 * Leaves genuine numbers and booleans untouched so numeric formatting is preserved.
 */
export function sanitizeCellValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function sanitizeExportRow(row) {
  const clean = {};
  for (const [key, val] of Object.entries(row)) {
    clean[key] = sanitizeCellValue(val);
  }
  return clean;
}
