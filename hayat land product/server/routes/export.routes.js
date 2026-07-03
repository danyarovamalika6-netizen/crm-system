import { Router } from "express";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";
import { recordAudit } from "../utils/audit.js";

export const exportRouter = Router();

exportRouter.use(requireAuth);

/** GET /api/v1/export/students.xlsx — full student list as an Excel workbook. */
exportRouter.get(
  "/students.xlsx",
  requireRole("DIREKTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Hayat Land Academy CRM";
    const sheet = workbook.addWorksheet("O'quvchilar");

    sheet.columns = [
      { header: "ID", key: "id", width: 8 },
      { header: "Ismi", key: "ism", width: 28 },
      { header: "Telefon", key: "tel", width: 18 },
      { header: "Guruh", key: "guruh", width: 24 },
      { header: "Oylik to'lov", key: "oylikTolov", width: 16 },
      { header: "To'langan", key: "tolanganSumma", width: 16 },
      { header: "Holat", key: "tolovHolati", width: 16 },
    ];
    sheet.getRow(1).font = { bold: true };

    // Load groups and students from Supabase
    const { data: groups = [] } = await supabaseAdmin.from("groups").select("id,name");
    const guruhMap = new Map((groups || []).map((g) => [g.id, g.name]));
    const { data: students = [] } = await supabaseAdmin.from("students").select("id,full_name,phone,group_id,monthly_fee,paid_amount,payment_status");
    (students || []).forEach((o) => {
      sheet.addRow({
        id: o.id,
        ism: o.full_name,
        tel: o.phone || "",
        guruh: guruhMap.get(o.group_id) || "—",
        oylikTolov: o.monthly_fee,
        tolanganSumma: o.paid_amount,
        tolovHolati: o.payment_status,
      });
    });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="oquvchilar.xlsx"');

    await recordAudit(req, { action: "EXPORT", tableName: "students", recordId: "xlsx" });

    await workbook.xlsx.write(res);
    res.end();
  })
);

/** GET /api/v1/export/payments.pdf — payments report as PDF. */
exportRouter.get(
  "/payments.pdf",
  requireRole("DIREKTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");
    const doc = new PDFDocument({ margin: 40, size: "A4" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="tolovlar.pdf"');

    await recordAudit(req, { action: "EXPORT", tableName: "payments", recordId: "pdf" });

    // Fetch payments with student name
    const { data: payments = [] } = await supabaseAdmin.from("payments").select("id,amount,paid_at,paid_time,recorded_by_name,student_id, student:students(full_name)");

    doc.pipe(res);
    doc.fontSize(18).text("Hayat Land Academy — To'lovlar hisoboti", { align: "left" });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#666").text(`Yaratildi: ${new Date().toLocaleString("uz-UZ")}`);
    doc.moveDown();

    doc.fillColor("#000").fontSize(11);
    let total = 0;
    (payments || []).forEach((t, i) => {
      total += Number(t.amount || 0);
      const studentName = t.student?.full_name || "—";
      doc.text(`${i + 1}. ${studentName} — ${Number(t.amount).toLocaleString("uz-UZ")} so'm — ${t.paid_at} ${t.paid_time} (${t.recorded_by_name})`);
    });

    doc.moveDown();
    doc.fontSize(13).text(`Jami: ${total.toLocaleString("uz-UZ")} so'm`, { align: "right" });

    doc.end();
  })
);
