import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { parseListQuery } from "../utils/pagination.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";

export const auditRouter = Router();

auditRouter.use(requireAuth, requireRole("DIREKTOR", "ADMIN"));

/** GET /api/v1/audit-logs?page=&pageSize=&search= */
auditRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = parseListQuery(req.query);

    if (isSupabaseConfigured && supabaseAdmin) {
      let query = supabaseAdmin
        .from("audit_logs")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

      if (req.user.role === "ADMIN" && req.user.branchId) {
        query = query.eq("branch_id", req.user.branchId);
      }

      const from = (q.page - 1) * q.pageSize;
      const { data, error, count } = await query.range(from, from + q.pageSize - 1);
      if (error) throw error;

      return res.json({
        ok: true,
        data,
        pagination: { page: q.page, pageSize: q.pageSize, total: count || 0, totalPages: Math.max(1, Math.ceil((count || 0) / q.pageSize)) },
      });
    }

    throw new Error("Supabase sozlanmagan");
  })
);
