import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Generic PDF table exporter. Downloads a landscape A4 PDF with a title,
 * generated timestamp, and a table of the supplied rows.
 */
export function exportToPDF(options: {
  fileName?: string;
  title: string;
  columns: string[];
  rows: (string | number)[][];
  subtitle?: string;
}): void {
  const { fileName = "export", title, columns, rows, subtitle } = options;

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text(title, 40, 40);

  doc.setFontSize(10);
  doc.setTextColor(120);
  const generated = `Yaratildi: ${new Date().toLocaleString("uz-UZ")}`;
  doc.text(subtitle ? `${subtitle}  •  ${generated}` : generated, 40, 58);

  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: 75,
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [79, 70, 229] }, // indigo to match app theme
    alternateRowStyles: { fillColor: [245, 245, 250] },
  });

  doc.save(`${fileName}.pdf`);
}
