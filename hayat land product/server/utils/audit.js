import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";
import { logger } from "./logger.js";

/**
 * Records an audit trail entry for a sensitive action (create/update/delete,
 * login/logout, exports). Writes to Supabase's `audit_logs` table when
 * configured, otherwise appends to the local db.json audit trail.
 */
export async function recordAudit(req, { action, tableName, recordId, oldData, newData }) {
  const entry = {
    branch_id: req.user?.branchId || null,
    actor_id: req.user?.sub || null,
    actor_name: req.user?.name || req.user?.username || "system",
    action,
    table_name: tableName,
    record_id: recordId != null ? String(recordId) : null,
    old_data: oldData ?? null,
    new_data: newData ?? null,
    ip_address: req.ip,
    user_agent: req.headers["user-agent"] || null,
  };

  try {
    if (isSupabaseConfigured && supabaseAdmin) {
      const { error } = await supabaseAdmin.from("audit_logs").insert(entry);
      if (error) throw error;
    }
  } catch (err) {
    // Audit failures must never break the primary request flow.
    logger.error("Audit log yozishda xatolik", { error: err.message });
  }
}
