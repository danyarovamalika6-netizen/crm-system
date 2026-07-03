import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";

export const legacyDataRouter = Router();

// Sync: Frontend ma'lumotlarini serverga saqlash (existing behaviour preserved)
legacyDataRouter.post(
  "/sync",
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const incoming = req.body || {};

    // Upsert groups (guruhlar)
    if (Array.isArray(incoming.guruhlar) && incoming.guruhlar.length) {
      const payload = incoming.guruhlar.map((g) => ({ id: g.id, name: g.nom, teacher_name: g.oqituvchi, telegram_chat_id: g.telegramChatId || null, branch_id: req.user?.branchId || null }));
      await supabaseAdmin.from("groups").upsert(payload, { onConflict: "id" });
    }

    // Upsert students (oquvchilar)
    if (Array.isArray(incoming.oquvchilar) && incoming.oquvchilar.length) {
      const payload = incoming.oquvchilar.map((s) => ({
        id: s.id,
        full_name: s.ism,
        phone: s.tel || null,
        group_id: s.guruhId || null,
        monthly_fee: s.oylikTolov || 0,
        paid_amount: s.tolanganSumma || 0,
        payment_status: s.tolovHolati || "TOLANMAGAN",
        payment_date: s.tolovSanasi || null,
        branch_id: req.user?.branchId || null,
      }));
      await supabaseAdmin.from("students").upsert(payload, { onConflict: "id" });
    }

    // Upsert payments (tolovlar)
    if (Array.isArray(incoming.tolovlar) && incoming.tolovlar.length) {
      const payload = incoming.tolovlar.map((t) => ({
        id: t.id,
        student_id: t.oquvchiId,
        amount: t.summa,
        paid_at: t.sana,
        paid_time: t.vaqt,
        recorded_by_name: t.adminIsm,
        branch_id: req.user?.branchId || null,
      }));
      await supabaseAdmin.from("payments").upsert(payload, { onConflict: "id" });
    }

    res.json({ ok: true });
  })
);

// Load: Serverdagi ma'lumotlarni yuklash
legacyDataRouter.get(
  "/data",
  asyncHandler(async (req, res) => {
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const { data: students = [] } = await supabaseAdmin.from("students").select("*");
    const { data: groups = [] } = await supabaseAdmin.from("groups").select("*");
    const { data: payments = [] } = await supabaseAdmin.from("payments").select("*");

    // Map to legacy-like shape for compatibility
    const oquvchilar = (students || []).map((s) => ({ id: s.id, ism: s.full_name, tel: s.phone, guruhId: s.group_id, oylikTolov: s.monthly_fee, tolanganSumma: s.paid_amount, tolovHolati: s.payment_status, tolovSanasi: s.payment_date }));
    const guruhlar = (groups || []).map((g) => ({ id: g.id, nom: g.name, oqituvchi: g.teacher_name, telegramChatId: g.telegram_chat_id }));
    const tolovlar = (payments || []).map((p) => ({ id: p.id, oquvchiId: p.student_id, summa: p.amount, sana: p.paid_at, vaqt: p.paid_time, adminIsm: p.recorded_by_name }));

    res.json({ ok: true, data: { oquvchilar, guruhlar, tolovlar, settings: {} } });
  })
);

// Settings update
legacyDataRouter.post(
  "/settings",
  asyncHandler(async (req, res) => {
    // No dedicated settings table in Supabase schema. Persist a few branch-level fields if provided.
    if (!isSupabaseConfigured || !supabaseAdmin) throw new Error("Supabase is not configured");

    const branchId = req.user?.branchId;
    if (!branchId) return res.status(400).json({ ok: false, error: "branchId missing" });

    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.address) updates.address = req.body.address;
    if (req.body.phone) updates.phone = req.body.phone;

    if (Object.keys(updates).length) {
      await supabaseAdmin.from("branches").update(updates).eq("id", branchId);
    }

    res.json({ ok: true });
  })
);
