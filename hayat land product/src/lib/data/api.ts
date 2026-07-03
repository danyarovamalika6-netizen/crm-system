import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "../supabase/client";
import type {
  Group, Student, Payment, AttendanceRecord, AttendanceEntry,
  Expense, MessageRow, TeacherPercentage, Staff, AttendanceStatus,
} from "../supabase/types";
import type {
  AppData, Guruh, Oquvchi, Tolov, Davomat, DavomatYozuv, Xarajat, Xabar, Xodim,
  AcademySettings, TolovHolati,
} from "./types";

/**
 * The hand-written `Database` type (src/lib/supabase/types.ts) intentionally
 * only models `Row`/`Insert`/`Update` shapes and omits full relationship
 * metadata (`Relationships`, `Views`, `Functions`), which postgrest-js v2's
 * generics need to type-check embedded-resource selects (e.g.
 * `select("*, students(full_name)")`) and upserts precisely. Rather than
 * hand-maintaining that generated metadata, this module talks to Supabase
 * through a loosely-typed handle and relies on the explicit mapper
 * functions below (and this file's own function signatures) as the actual
 * type boundary for the rest of the app.
 */
type AnyClient = SupabaseClient<any, any, any>;

/**
 * Every table in this app belongs to a single branch/filial. The base
 * schema (supabase/migrations/0001_init_schema.sql) seeds exactly one
 * branch with this fixed id, so the frontend can address it directly
 * without an extra round-trip.
 */
export const BRANCH_ID = "00000000-0000-0000-0000-000000000001";

const ACADEMY_SETTINGS_KEY = "academy_settings";

function db(): AnyClient {
  const client = getSupabase();
  if (!client) {
    throw new Error(
      "Supabase sozlanmagan. .env faylida VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY qiymatlarini kiriting."
    );
  }
  return client as unknown as AnyClient;
}

export { isSupabaseConfigured };

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`${what} topilmadi`);
  return value;
}

// ─── Mappers: Supabase row → app view-model ────────────────────────────────
function mapGuruh(row: Group): Guruh {
  return {
    id: row.id,
    nom: row.name,
    fan: row.subject,
    oqituvchi: row.teacher_name ?? "",
    jadval: row.schedule ?? "",
    telegramChatId: row.telegram_chat_id ?? undefined,
  };
}

function mapOquvchi(row: Student): Oquvchi {
  return {
    id: row.id,
    ism: row.full_name,
    tel: row.phone ?? "",
    guruhId: row.group_id ?? "",
    oylikTolov: Number(row.monthly_fee),
    tolanganSumma: Number(row.paid_amount),
    tolovHolati: row.payment_status,
    tolovSanasi: row.payment_date,
  };
}

function mapTolov(row: Payment & { students?: { full_name: string } | null }): Tolov {
  return {
    id: row.id,
    oquvchiId: row.student_id,
    oquvchiIsm: row.students?.full_name ?? row.recorded_by_name ?? "",
    summa: Number(row.amount),
    sana: row.paid_at,
    vaqt: (row.paid_time || "").slice(0, 5),
    adminIsm: row.recorded_by_name ?? "",
  };
}

function mapDavomat(row: AttendanceRecord & { attendance_entries?: AttendanceEntry[] }): Davomat {
  return {
    id: row.id,
    guruhId: row.group_id,
    sana: row.date,
    yozuvlar: (row.attendance_entries ?? []).map((e): DavomatYozuv => ({ oquvchiId: e.student_id, holat: e.status })),
  };
}

function mapXarajat(row: Expense): Xarajat {
  return {
    id: row.id,
    sarlavha: row.title,
    summa: Number(row.amount),
    sana: row.expense_date,
    kategoriya: row.category,
    izoh: row.note ?? "",
  };
}

function mapXabar(row: MessageRow): Xabar {
  return {
    id: row.id,
    sarlavha: row.title,
    matn: row.body,
    sana: (row.created_at || "").slice(0, 10),
    oqilgan: row.is_read,
  };
}

function mapXodim(row: Staff): Xodim {
  return {
    id: row.id,
    ism: row.full_name,
    username: row.username,
    password: row.password,
    fan: row.subject ?? undefined,
    tel: row.phone ?? undefined,
    foiz: Number(row.percent),
  };
}

// ─── Bulk load ──────────────────────────────────────────────────────────────
export async function fetchAppData(): Promise<AppData> {
  const supabase = db();

  const [
    guruhlarRes, oquvchilarRes, tolovlarRes, davomatlarRes,
    xarajatlarRes, xabarlarRes, xodimlarRes, foizlarRes, academyRes,
  ] = await Promise.all([
    supabase.from("groups").select("*").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("students").select("*").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("payments").select("*, students(full_name)").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("attendance_records").select("*, attendance_entries(*)").eq("branch_id", BRANCH_ID),
    supabase.from("expenses").select("*").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("messages").select("*").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("staff").select("*").eq("branch_id", BRANCH_ID).order("created_at"),
    supabase.from("teacher_percentages").select("*").eq("branch_id", BRANCH_ID),
    supabase.from("app_state").select("*").eq("key", ACADEMY_SETTINGS_KEY).maybeSingle(),
  ]);

  for (const res of [guruhlarRes, oquvchilarRes, tolovlarRes, davomatlarRes, xarajatlarRes, xabarlarRes, xodimlarRes, foizlarRes]) {
    if (res.error) throw res.error;
  }
  // app_state select uses maybeSingle(); a "no rows" case is not an error there.
  if (academyRes.error) throw academyRes.error;

  const foizlar: Record<string, number> = {};
  (foizlarRes.data as TeacherPercentage[] | null ?? []).forEach(r => { foizlar[r.teacher_name] = Number(r.percent); });

  return {
    guruhlar: (guruhlarRes.data as Group[] | null ?? []).map(mapGuruh),
    oquvchilar: (oquvchilarRes.data as Student[] | null ?? []).map(mapOquvchi),
    tolovlar: (tolovlarRes.data as (Payment & { students?: { full_name: string } | null })[] | null ?? []).map(mapTolov),
    davomatlar: (davomatlarRes.data as (AttendanceRecord & { attendance_entries?: AttendanceEntry[] })[] | null ?? []).map(mapDavomat),
    xarajatlar: (xarajatlarRes.data as Expense[] | null ?? []).map(mapXarajat),
    xabarlar: (xabarlarRes.data as MessageRow[] | null ?? []).map(mapXabar),
    xodimlar: (xodimlarRes.data as Staff[] | null ?? []).map(mapXodim),
    foizlar,
    academy: (academyRes.data?.value as AcademySettings | undefined) ?? {},
  };
}

// ─── Guruhlar (groups) ──────────────────────────────────────────────────────
export async function createGuruh(input: Omit<Guruh, "id">): Promise<Guruh> {
  const { data, error } = await db().from("groups").insert({
    branch_id: BRANCH_ID,
    name: input.nom,
    subject: input.fan,
    teacher_name: input.oqituvchi,
    schedule: input.jadval || null,
    telegram_chat_id: input.telegramChatId || null,
  }).select().single();
  if (error) throw error;
  return mapGuruh(must(data, "Guruh"));
}

export async function updateGuruh(id: string, input: Omit<Guruh, "id">): Promise<Guruh> {
  const { data, error } = await db().from("groups").update({
    name: input.nom,
    subject: input.fan,
    teacher_name: input.oqituvchi,
    schedule: input.jadval || null,
    telegram_chat_id: input.telegramChatId || null,
  }).eq("id", id).select().single();
  if (error) throw error;
  return mapGuruh(must(data, "Guruh"));
}

export async function deleteGuruh(id: string): Promise<void> {
  // Original localStorage behaviour removed enrolled students together with
  // the group, so mirror that explicitly (the FK itself only SET NULLs).
  const { error: studentsErr } = await db().from("students").delete().eq("group_id", id);
  if (studentsErr) throw studentsErr;
  const { error } = await db().from("groups").delete().eq("id", id);
  if (error) throw error;
}

// ─── Oquvchilar (students) ──────────────────────────────────────────────────
export async function createOquvchi(input: { ism: string; tel: string; guruhId: string; oylikTolov: number }): Promise<Oquvchi> {
  const { data, error } = await db().from("students").insert({
    branch_id: BRANCH_ID,
    group_id: input.guruhId || null,
    full_name: input.ism,
    phone: input.tel || null,
    monthly_fee: input.oylikTolov,
    paid_amount: 0,
    payment_status: "TOLANMAGAN",
    payment_date: null,
  }).select().single();
  if (error) throw error;
  return mapOquvchi(must(data, "O'quvchi"));
}

export async function updateOquvchi(id: string, input: { ism: string; tel: string; guruhId: string; oylikTolov: number }): Promise<Oquvchi> {
  const { data, error } = await db().from("students").update({
    group_id: input.guruhId || null,
    full_name: input.ism,
    phone: input.tel || null,
    monthly_fee: input.oylikTolov,
  }).eq("id", id).select().single();
  if (error) throw error;
  return mapOquvchi(must(data, "O'quvchi"));
}

export async function deleteOquvchi(id: string): Promise<void> {
  const { error } = await db().from("students").delete().eq("id", id);
  if (error) throw error;
}

// ─── To'lovlar (payments) ────────────────────────────────────────────────────
export async function recordPayment(
  oquvchi: Oquvchi, summa: number, sana: string, vaqt: string, adminIsm: string
): Promise<{ tolov: Tolov; oquvchi: Oquvchi }> {
  const supabase = db();
  const { data: payRow, error: payErr } = await supabase.from("payments").insert({
    branch_id: BRANCH_ID,
    student_id: oquvchi.id,
    amount: summa,
    paid_at: sana,
    paid_time: vaqt,
    recorded_by_name: adminIsm,
  }).select().single();
  if (payErr) throw payErr;

  const yangi = oquvchi.tolanganSumma + summa;
  const holat: TolovHolati = yangi >= oquvchi.oylikTolov ? "TOLANGAN" : yangi > 0 ? "QISMAN" : "TOLANMAGAN";
  const { data: studentRow, error: studentErr } = await supabase.from("students").update({
    paid_amount: yangi,
    payment_status: holat,
    payment_date: sana,
  }).eq("id", oquvchi.id).select().single();
  if (studentErr) throw studentErr;

  const tolov = mapTolov({ ...(must(payRow, "To'lov") as Payment), students: { full_name: oquvchi.ism } });
  return { tolov, oquvchi: mapOquvchi(must(studentRow, "O'quvchi")) };
}

// ─── Davomat (attendance) ────────────────────────────────────────────────────
export async function setDavomatHolat(guruhId: string, sana: string, oquvchiId: string, holat: AttendanceStatus): Promise<Davomat> {
  const supabase = db();
  const { data: recRow, error: recErr } = await supabase
    .from("attendance_records")
    .upsert({ branch_id: BRANCH_ID, group_id: guruhId, date: sana }, { onConflict: "group_id,date" })
    .select()
    .single();
  if (recErr) throw recErr;
  const record = must(recRow, "Davomat yozuvi") as AttendanceRecord;

  const { error: entryErr } = await supabase
    .from("attendance_entries")
    .upsert({ attendance_id: record.id, student_id: oquvchiId, status: holat }, { onConflict: "attendance_id,student_id" });
  if (entryErr) throw entryErr;

  const { data: fullRow, error: fullErr } = await supabase
    .from("attendance_records")
    .select("*, attendance_entries(*)")
    .eq("id", record.id)
    .single();
  if (fullErr) throw fullErr;
  return mapDavomat(must(fullRow, "Davomat yozuvi") as AttendanceRecord & { attendance_entries: AttendanceEntry[] });
}

// ─── Xarajatlar (expenses) ───────────────────────────────────────────────────
export async function createXarajat(input: { sarlavha: string; summa: number; sana: string; kategoriya: string; izoh: string }): Promise<Xarajat> {
  const { data, error } = await db().from("expenses").insert({
    branch_id: BRANCH_ID,
    title: input.sarlavha,
    amount: input.summa,
    expense_date: input.sana,
    category: input.kategoriya,
    note: input.izoh || null,
  }).select().single();
  if (error) throw error;
  return mapXarajat(must(data, "Xarajat"));
}

export async function updateXarajat(id: string, input: { sarlavha: string; summa: number; sana: string; kategoriya: string; izoh: string }): Promise<Xarajat> {
  const { data, error } = await db().from("expenses").update({
    title: input.sarlavha,
    amount: input.summa,
    expense_date: input.sana,
    category: input.kategoriya,
    note: input.izoh || null,
  }).eq("id", id).select().single();
  if (error) throw error;
  return mapXarajat(must(data, "Xarajat"));
}

export async function deleteXarajat(id: string): Promise<void> {
  const { error } = await db().from("expenses").delete().eq("id", id);
  if (error) throw error;
}

// ─── Xabarlar (messages) ─────────────────────────────────────────────────────
export async function createXabar(input: { sarlavha: string; matn: string }): Promise<Xabar> {
  const { data, error } = await db().from("messages").insert({
    branch_id: BRANCH_ID,
    title: input.sarlavha,
    body: input.matn,
    is_read: false,
  }).select().single();
  if (error) throw error;
  return mapXabar(must(data, "Xabar"));
}

export async function markXabarRead(id: string): Promise<Xabar> {
  const { data, error } = await db().from("messages").update({ is_read: true }).eq("id", id).select().single();
  if (error) throw error;
  return mapXabar(must(data, "Xabar"));
}

export async function markAllXabarlarRead(): Promise<void> {
  const { error } = await db().from("messages").update({ is_read: true }).eq("branch_id", BRANCH_ID).eq("is_read", false);
  if (error) throw error;
}

export async function deleteXabar(id: string): Promise<void> {
  const { error } = await db().from("messages").delete().eq("id", id);
  if (error) throw error;
}

// ─── Xodimlar (staff / dynamic teacher accounts) ────────────────────────────
export async function createXodim(input: { ism: string; username: string; password: string; fan: string; tel: string; foiz: number }): Promise<Xodim> {
  const { data, error } = await db().from("staff").insert({
    branch_id: BRANCH_ID,
    full_name: input.ism,
    username: input.username,
    password: input.password,
    subject: input.fan || null,
    phone: input.tel || null,
    percent: input.foiz,
  }).select().single();
  if (error) throw error;
  return mapXodim(must(data, "Xodim"));
}

export async function updateXodim(id: string, input: { ism: string; username: string; password: string; fan: string; tel: string; foiz: number }): Promise<Xodim> {
  const { data, error } = await db().from("staff").update({
    full_name: input.ism,
    username: input.username,
    password: input.password,
    subject: input.fan || null,
    phone: input.tel || null,
    percent: input.foiz,
  }).eq("id", id).select().single();
  if (error) throw error;
  return mapXodim(must(data, "Xodim"));
}

export async function deleteXodim(id: string): Promise<void> {
  const { error } = await db().from("staff").delete().eq("id", id);
  if (error) throw error;
}

export async function findStaffByCredentials(username: string, password: string): Promise<Xodim | null> {
  const { data, error } = await db().from("staff")
    .select("*")
    .eq("username", username)
    .eq("password", password)
    .maybeSingle();
  if (error) throw error;
  return data ? mapXodim(data as Staff) : null;
}

// ─── Foizlar (teacher percentages) ──────────────────────────────────────────
export async function setFoiz(teacherName: string, foiz: number): Promise<void> {
  const { error } = await db().from("teacher_percentages").upsert(
    { branch_id: BRANCH_ID, teacher_name: teacherName, percent: foiz },
    { onConflict: "branch_id,teacher_name" }
  );
  if (error) throw error;
}

// ─── Academy settings (logo, contact info, telegram bot) ───────────────────
export async function saveAcademySettings(patch: AcademySettings): Promise<AcademySettings> {
  const supabase = db();
  const { data: existing, error: readErr } = await supabase.from("app_state").select("*").eq("key", ACADEMY_SETTINGS_KEY).maybeSingle();
  if (readErr) throw readErr;
  const merged: AcademySettings = { ...(existing?.value as AcademySettings | undefined ?? {}), ...patch };
  const { data, error } = await supabase.from("app_state").upsert(
    { key: ACADEMY_SETTINGS_KEY, value: merged },
    { onConflict: "key" }
  ).select().single();
  if (error) throw error;
  return (must(data, "Sozlamalar").value as AcademySettings) ?? {};
}
