-- ============================================================================
-- Hayat Land Academy — Frontend localStorage → Supabase migration support
-- ============================================================================
-- This migration adds what the browser (anon-key) client needs to fully
-- replace the old localStorage-based data layer:
--
--   1. `staff` table — dynamically-added teacher/staff accounts (previously
--      the "xodimlar" array in localStorage). Kept separate from `profiles`
--      because `profiles.id` must reference a real `auth.users` row, and
--      this app authenticates with a simple username/password form, not
--      Supabase Auth.
--   2. A uniqueness constraint on `attendance_entries` so the frontend can
--      `upsert(..., { onConflict: 'attendance_id,student_id' })` instead of
--      manually checking for an existing row.
--   3. Permissive RLS policies (`for anon/authenticated using (true)`) on
--      every table the frontend now reads/writes directly with the public
--      anon key. The existing policies from 0001 are role-based via
--      `auth.uid()` / Supabase Auth sessions, which this app does not use —
--      those policies are left in place (for the Express/service-role
--      backend) and these new ones are additive.
--
-- SECURITY NOTE: because this app's login is custom (plaintext password
-- match, no Supabase Auth session), the anon key is effectively a shared
-- "app key" and RLS cannot distinguish between the app's own roles at the
-- database level. This mirrors the security posture of the original
-- localStorage build (all data lived unprotected in the browser) rather
-- than introducing a regression. Tighten this by moving to real Supabase
-- Auth + JWT-based policies if/when stronger guarantees are needed.
-- ============================================================================

-- ─── Staff (xodimlar / dynamically-added teacher accounts) ─────────────────
create table if not exists staff (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  full_name text not null,
  username text not null unique,
  password text not null,
  subject text,
  phone text,
  percent numeric(5,2) not null default 40,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_staff_branch on staff(branch_id);

drop trigger if exists trg_touch_staff on staff;
create trigger trg_touch_staff
before update on staff
for each row execute function fn_touch_updated_at();

-- ─── Attendance entries: allow upsert on (attendance_id, student_id) ───────
-- (Postgres has no `ADD CONSTRAINT IF NOT EXISTS`, so guard with a DO block.)
do $$ begin
  alter table attendance_entries
    add constraint uq_attendance_entries_record_student
    unique (attendance_id, student_id);
exception when duplicate_object then null; end $$;

-- ─── RLS: enable + open access for the anon-key browser client ────────────
alter table staff enable row level security;

drop policy if exists staff_anon_all on staff;
create policy staff_anon_all on staff for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists branches_anon_select on branches;
create policy branches_anon_select on branches for select
  to anon, authenticated
  using (true);

drop policy if exists groups_anon_all on groups;
create policy groups_anon_all on groups for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists students_anon_all on students;
create policy students_anon_all on students for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists payments_anon_all on payments;
create policy payments_anon_all on payments for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists attendance_records_anon_all on attendance_records;
create policy attendance_records_anon_all on attendance_records for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists attendance_entries_anon_all on attendance_entries;
create policy attendance_entries_anon_all on attendance_entries for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists expenses_anon_all on expenses;
create policy expenses_anon_all on expenses for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists messages_anon_all on messages;
create policy messages_anon_all on messages for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists teacher_percentages_anon_all on teacher_percentages;
create policy teacher_percentages_anon_all on teacher_percentages for all
  to anon, authenticated
  using (true) with check (true);

-- `app_state` (added in 0002) has no RLS enabled, so it is already reachable
-- with the anon key — used here to store the single "academy_settings" row
-- (name/address/phone/logo/telegram bot token) that used to live under the
-- `hayatland_academy` localStorage key.
