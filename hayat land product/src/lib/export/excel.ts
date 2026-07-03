import * as XLSX from "xlsx";

/**
 * Generic Excel exporter. Accepts an array of plain objects and downloads
 * a .xlsx file. Column headers are derived from object keys unless
 * `headers` is provided to control order/labels.
 */
export function exportToExcel<T extends Record<string, unknown>>(
  rows: T[],
  options: {
    fileName?: string;
    sheetName?: string;
    headers?: { key: keyof T; label: string }[];
  } = {}
): void {
  const { fileName = "export", sheetName = "Sheet1", headers } = options;

  const data = headers
    ? rows.map((row) => {
        const out: Record<string, unknown> = {};
        headers.forEach((h) => {
          out[h.label] = row[h.key];
        });
        return out;
      })
    : rows;

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // Auto-size columns roughly based on content length
  const colWidths = Object.keys(data[0] ?? {}).map((key) => {
    const maxLen = Math.max(
      key.length,
      ...data.map((r) => String((r as Record<string, unknown>)[key] ?? "").length)
    );
    return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
  });
  worksheet["!cols"] = colWidths;

  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}
