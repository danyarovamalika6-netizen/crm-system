import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { studentCreateSchema, studentUpdateSchema, listQuerySchema } from "../validation/schemas.js";
import { parseListQuery } from "../utils/pagination.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";
import { recordAudit } from "../utils/audit.js";

export const studentsRouter = Router();

studentsRouter.use(requireAuth);

/**
 * GET /api/v1/students?page=&pageSize=&search=&guruhId=&tolovHolati=&sortBy=&sortDir=
 * Supports search by name/phone, filter by group and payment status, pagination and sorting.
 * Teachers are automatically scoped to their own groups' students.
 */
studentsRouter.get(
  "/",
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = parseListQuery(req.query);
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const colMap = {
      ism: "full_name",
      tel: "phone",
      guruhId: "group_id",
      oylikTolov: "monthly_fee",
      tolanganSumma: "paid_amount",
      tolovHolati: "payment_status",
      tolovSanasi: "payment_date",
    };

    // Build base query
    let query = supabaseAdmin.from("students").select("*", { count: "exact" });

    // Teacher scoping: find teacher's groups and filter by group_id
    if (req.user.role === "TEACHER") {
      const { data: groups } = await supabaseAdmin.from("groups").select("id").eq("teacher_name", req.user.oqituvchiIsm);
      const myIds = (groups || []).map((g) => g.id);
      if (!myIds.length) {
        return res.json({ ok: true, data: [], pagination: { page: q.page, pageSize: q.pageSize, total: 0, totalPages: 1 } });
      }
      query = query.in("group_id", myIds);
    }

    if (req.query.guruhId) query = query.eq("group_id", req.query.guruhId);
    if (req.query.tolovHolati) query = query.eq("payment_status", req.query.tolovHolati);
    if (q.search) {
      const needle = `%${q.search}%`;
      query = query.or(`full_name.ilike.${needle},phone.ilike.${needle}`);
    }

    if (q.sortBy) {
      const dbCol = colMap[q.sortBy] || q.sortBy;
      query = query.order(dbCol, { ascending: q.sortDir !== "desc" });
    }

    const start = (q.page - 1) * q.pageSize;
    const end = start + q.pageSize - 1;
    const { data: rows = [], count, error } = await query.range(start, end);
    if (error) throw error;

    // Map DB rows to legacy shape expected by frontend
    const data = (rows || []).map((r) => ({
      id: r.id,
      ism: r.full_name,
      tel: r.phone || "",
      guruhId: r.group_id,
      oylikTolov: Number(r.monthly_fee) || 0,
      tolanganSumma: Number(r.paid_amount) || 0,
      tolovHolati: r.payment_status,
      tolovSanasi: r.payment_date || null,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));

    const total = Number(count || data.length);

    return res.json({ ok: true, data, pagination: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) } });
  })
);

studentsRouter.post(
  "/",
  requireRole("DIREKTOR", "ADMIN"),
  validate({ body: studentCreateSchema }),
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const toInsert = {
      full_name: req.body.ism,
      phone: req.body.tel || "",
      group_id: req.body.guruhId || null,
      monthly_fee: Number(req.body.oylikTolov) || 0,
      paid_amount: 0,
      payment_status: "TOLANMAGAN",
      payment_date: null,
      branch_id: req.user?.branchId || null,
    };

    const { data: inserted, error } = await supabaseAdmin.from("students").insert(toInsert).select().single();
    if (error) throw error;

    const newStudent = {
      id: inserted.id,
      ism: inserted.full_name,
      tel: inserted.phone || "",
      guruhId: inserted.group_id,
      oylikTolov: Number(inserted.monthly_fee) || 0,
      tolanganSumma: Number(inserted.paid_amount) || 0,
      tolovHolati: inserted.payment_status,
      tolovSanasi: inserted.payment_date || null,
    };

    await recordAudit(req, { action: "INSERT", tableName: "students", recordId: newStudent.id, newData: newStudent });

    res.status(201).json({ ok: true, data: newStudent });
  })
);

studentsRouter.patch(
  "/:id",
  requireRole("DIREKTOR", "ADMIN"),
  validate({ body: studentUpdateSchema }),
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const id = req.params.id;
    const { data: existing, error: getErr } = await supabaseAdmin.from("students").select("*").eq("id", id).single();
    if (getErr || !existing) throw ApiError.notFound("O'quvchi topilmadi");

    const updates = {};
    if (req.body.ism) updates.full_name = req.body.ism;
    if (req.body.tel !== undefined) updates.phone = req.body.tel;
    if (req.body.guruhId) updates.group_id = req.body.guruhId;
    if (req.body.oylikTolov !== undefined) updates.monthly_fee = Number(req.body.oylikTolov);

    const { data: updatedRow, error: updErr } = await supabaseAdmin.from("students").update(updates).eq("id", id).select().single();
    if (updErr) throw updErr;

    const updated = {
      id: updatedRow.id,
      ism: updatedRow.full_name,
      tel: updatedRow.phone || "",
      guruhId: updatedRow.group_id,
      oylikTolov: Number(updatedRow.monthly_fee) || 0,
      tolanganSumma: Number(updatedRow.paid_amount) || 0,
      tolovHolati: updatedRow.payment_status,
      tolovSanasi: updatedRow.payment_date || null,
    };

    await recordAudit(req, { action: "UPDATE", tableName: "students", recordId: id, oldData: existing, newData: updated });

    res.json({ ok: true, data: updated });
  })
); 

studentsRouter.delete(
  "/:id",
  requireRole("DIREKTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const id = req.params.id;
    const { data: existing, error: getErr } = await supabaseAdmin.from("students").select("*").eq("id", id).single();
    if (getErr || !existing) throw ApiError.notFound("O'quvchi topilmadi");

    const { error: delErr } = await supabaseAdmin.from("students").delete().eq("id", id);
    if (delErr) throw delErr;

    await recordAudit(req, { action: "DELETE", tableName: "students", recordId: id, oldData: existing });

    res.json({ ok: true });
  })
);
