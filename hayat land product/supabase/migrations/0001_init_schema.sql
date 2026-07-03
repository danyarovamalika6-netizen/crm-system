-- ============================================================================
-- Hayat Land Academy CRM — Production Database Schema
-- Supabase / PostgreSQL
-- Includes: multi-branch support, RBAC, Row Level Security, audit logging
-- ============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ─── Enums ──────────────────────────────────────────────────────────────────
do $$ begin
  create type user_role as enum ('DIREKTOR', 'ADMIN', 'TEACHER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('TOLANGAN', 'TOLANMAGAN', 'QISMAN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('keldi', 'kelmadi', 'kech');
exception when duplicate_object then null; end $$;

do $$ begin
  create type audit_action as enum ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT');
exception when duplicate_object then null; end $$;

-- ─── Branches (multi-branch / filial support) ──────────────────────────────
create table if not exists branches (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  address text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Profiles (extends Supabase auth.users with app-level role/branch) ─────
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  full_name text not null,
  username text unique not null,
  role user_role not null default 'TEACHER',
  teacher_name text,         -- maps to "oqituvchiIsm" for TEACHER role
  monthly_salary numeric(14,2),
  salary_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_branch on profiles(branch_id);
create index if not exists idx_profiles_role on profiles(role);

-- ─── Groups (guruhlar) ──────────────────────────────────────────────────────
create table if not exists groups (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  name text not null,
  subject text not null,
  teacher_id uuid references profiles(id) on delete set null,
  teacher_name text,
  schedule text,
  telegram_chat_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_groups_branch on groups(branch_id);
create index if not exists idx_groups_teacher on groups(teacher_id);

-- ─── Students (o'quvchilar) ─────────────────────────────────────────────────
create table if not exists students (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  group_id uuid references groups(id) on delete set null,
  full_name text not null,
  phone text,
  monthly_fee numeric(14,2) not null default 0,
  paid_amount numeric(14,2) not null default 0,
  payment_status payment_status not null default 'TOLANMAGAN',
  payment_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_branch on students(branch_id);
create index if not exists idx_students_group on students(group_id);
create index if not exists idx_students_name on students using gin (to_tsvector('simple', full_name));
create index if not exists idx_students_status on students(payment_status);

-- ─── Payments (to'lovlar) ───────────────────────────────────────────────────
create table if not exists payments (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  paid_at date not null default current_date,
  paid_time time not null default current_time,
  recorded_by uuid references profiles(id),
  recorded_by_name text,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_branch on payments(branch_id);
create index if not exists idx_payments_student on payments(student_id);
create index if not exists idx_payments_date on payments(paid_at);

-- ─── Attendance (davomat) ───────────────────────────────────────────────────
create table if not exists attendance_records (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  date date not null,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique(group_id, date)
);

create table if not exists attendance_entries (
  id uuid primary key default uuid_generate_v4(),
  attendance_id uuid not null references attendance_records(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  status attendance_status not null default 'keldi'
);

create index if not exists idx_attendance_group on attendance_records(group_id, date);
create index if not exists idx_attendance_entries on attendance_entries(attendance_id);

-- ─── Expenses (xarajatlar) ──────────────────────────────────────────────────
create table if not exists expenses (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  title text not null,
  amount numeric(14,2) not null,
  expense_date date not null default current_date,
  category text not null,
  note text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_branch on expenses(branch_id);
create index if not exists idx_expenses_date on expenses(expense_date);

-- ─── Messages (xabarlar) ────────────────────────────────────────────────────
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid references branches(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── Teacher percentages (foizlar) ──────────────────────────────────────────
create table if not exists teacher_percentages (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references branches(id) on delete cascade,
  teacher_id uuid references profiles(id) on delete cascade,
  teacher_name text not null,
  percent numeric(5,2) not null default 0,
  updated_at timestamptz not null default now(),
  unique(branch_id, teacher_name)
);

-- ─── Audit logs ─────────────────────────────────────────────────────────────
create table if not exists audit_logs (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid references branches(id) on delete set null,
  actor_id uuid references profiles(id) on delete set null,
  actor_name text,
  action audit_action not null,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_table on audit_logs(table_name, record_id);
create index if not exists idx_audit_actor on audit_logs(actor_id);
create index if not exists idx_audit_created on audit_logs(created_at desc);

-- ============================================================================
-- Generic audit trigger function
-- ============================================================================
create or replace function fn_audit_trigger() returns trigger as $$
declare
  v_actor uuid;
  v_branch uuid;
begin
  begin
    v_actor := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  exception when others then
    v_actor := null;
  end;

  v_branch := coalesce(
    (case when TG_OP = 'DELETE' then (to_jsonb(old)->>'branch_id') else (to_jsonb(new)->>'branch_id') end)::uuid,
    null
  );

  insert into audit_logs (branch_id, actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_branch,
    v_actor,
    TG_OP::audit_action,
    TG_TABLE_NAME,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id')),
    case when TG_OP in ('UPDATE','DELETE') then to_jsonb(old) else null end,
    case when TG_OP in ('UPDATE','INSERT') then to_jsonb(new) else null end
  );

  return coalesce(new, old);
end;
$$ language plpgsql security definer;

-- Attach audit triggers to core business tables
do $$
declare
  t text;
begin
  foreach t in array array['students','payments','groups','expenses','attendance_records','teacher_percentages','profiles']
  loop
    execute format('drop trigger if exists trg_audit_%1$s on %1$s', t);
    execute format(
      'create trigger trg_audit_%1$s after insert or update or delete on %1$s
       for each row execute function fn_audit_trigger()', t);
  end loop;
end $$;

-- ============================================================================
-- updated_at auto-touch trigger
-- ============================================================================
create or replace function fn_touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  t text;
begin
  foreach t in array array['branches','profiles','groups','students','teacher_percentages']
  loop
    execute format('drop trigger if exists trg_touch_%1$s on %1$s', t);
    execute format(
      'create trigger trg_touch_%1$s before update on %1$s
       for each row execute function fn_touch_updated_at()', t);
  end loop;
end $$;

-- ============================================================================
-- Helper functions for RLS
-- ============================================================================
create or replace function auth_role() returns user_role as $$
  select role from profiles where id = auth.uid();
$$ language sql stable security definer;

create or replace function auth_branch_id() returns uuid as $$
  select branch_id from profiles where id = auth.uid();
$$ language sql stable security definer;

create or replace function auth_teacher_name() returns text as $$
  select teacher_name from profiles where id = auth.uid();
$$ language sql stable security definer;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table branches enable row level security;
alter table profiles enable row level security;
alter table groups enable row level security;
alter table students enable row level security;
alter table payments enable row level security;
alter table attendance_records enable row level security;
alter table attendance_entries enable row level security;
alter table expenses enable row level security;
alter table messages enable row level security;
alter table teacher_percentages enable row level security;
alter table audit_logs enable row level security;

-- Branches: DIREKTOR sees/manages all; others see only their own branch
drop policy if exists branches_select on branches;
create policy branches_select on branches for select
  using (auth_role() = 'DIREKTOR' or id = auth_branch_id());

drop policy if exists branches_write on branches;
create policy branches_write on branches for all
  using (auth_role() = 'DIREKTOR') with check (auth_role() = 'DIREKTOR');

-- Profiles: users see own profile + DIREKTOR/ADMIN see same-branch profiles
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select
  using (
    id = auth.uid()
    or auth_role() = 'DIREKTOR'
    or (auth_role() = 'ADMIN' and branch_id = auth_branch_id())
  );

drop policy if exists profiles_write on profiles;
create policy profiles_write on profiles for update
  using (id = auth.uid() or auth_role() = 'DIREKTOR')
  with check (id = auth.uid() or auth_role() = 'DIREKTOR');

drop policy if exists profiles_insert on profiles;
create policy profiles_insert on profiles for insert
  with check (auth_role() in ('DIREKTOR','ADMIN'));

drop policy if exists profiles_delete on profiles;
create policy profiles_delete on profiles for delete
  using (auth_role() = 'DIREKTOR');

-- Groups: scoped to branch; teachers see only their own groups
drop policy if exists groups_select on groups;
create policy groups_select on groups for select
  using (
    branch_id = auth_branch_id()
    and (auth_role() in ('DIREKTOR','ADMIN') or teacher_name = auth_teacher_name())
  );

drop policy if exists groups_write on groups;
create policy groups_write on groups for all
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'))
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

-- Students: scoped to branch; teachers see only their group's students
drop policy if exists students_select on students;
create policy students_select on students for select
  using (
    branch_id = auth_branch_id()
    and (
      auth_role() in ('DIREKTOR','ADMIN')
      or group_id in (select id from groups where teacher_name = auth_teacher_name())
    )
  );

drop policy if exists students_write on students;
create policy students_write on students for all
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'))
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

-- Payments: same branch scoping; ADMIN/DIREKTOR can write, TEACHER read-only (own groups)
drop policy if exists payments_select on payments;
create policy payments_select on payments for select
  using (
    branch_id = auth_branch_id()
    and (
      auth_role() in ('DIREKTOR','ADMIN')
      or student_id in (
        select s.id from students s join groups g on g.id = s.group_id
        where g.teacher_name = auth_teacher_name()
      )
    )
  );

drop policy if exists payments_write on payments;
create policy payments_write on payments for insert
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

drop policy if exists payments_update on payments;
create policy payments_update on payments for update
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'))
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

drop policy if exists payments_delete on payments;
create policy payments_delete on payments for delete
  using (branch_id = auth_branch_id() and auth_role() = 'DIREKTOR');

-- Attendance: teachers can manage their own groups, admins manage all in branch
drop policy if exists attendance_select on attendance_records;
create policy attendance_select on attendance_records for select
  using (
    branch_id = auth_branch_id()
    and (
      auth_role() in ('DIREKTOR','ADMIN')
      or group_id in (select id from groups where teacher_name = auth_teacher_name())
    )
  );

drop policy if exists attendance_write on attendance_records;
create policy attendance_write on attendance_records for all
  using (
    branch_id = auth_branch_id()
    and (
      auth_role() in ('DIREKTOR','ADMIN')
      or group_id in (select id from groups where teacher_name = auth_teacher_name())
    )
  )
  with check (
    branch_id = auth_branch_id()
    and (
      auth_role() in ('DIREKTOR','ADMIN')
      or group_id in (select id from groups where teacher_name = auth_teacher_name())
    )
  );

drop policy if exists attendance_entries_all on attendance_entries;
create policy attendance_entries_all on attendance_entries for all
  using (attendance_id in (select id from attendance_records))
  with check (attendance_id in (select id from attendance_records));

-- Expenses: ADMIN/DIREKTOR only
drop policy if exists expenses_select on expenses;
create policy expenses_select on expenses for select
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

drop policy if exists expenses_write on expenses;
create policy expenses_write on expenses for all
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'))
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

-- Messages: visible to everyone in the branch (or global if branch_id is null)
drop policy if exists messages_select on messages;
create policy messages_select on messages for select
  using (branch_id is null or branch_id = auth_branch_id());

drop policy if exists messages_write on messages;
create policy messages_write on messages for all
  using (auth_role() in ('DIREKTOR','ADMIN'))
  with check (auth_role() in ('DIREKTOR','ADMIN'));

-- Teacher percentages: ADMIN/DIREKTOR manage; teacher can read own
drop policy if exists teacher_pct_select on teacher_percentages;
create policy teacher_pct_select on teacher_percentages for select
  using (
    branch_id = auth_branch_id()
    and (auth_role() in ('DIREKTOR','ADMIN') or teacher_name = auth_teacher_name())
  );

drop policy if exists teacher_pct_write on teacher_percentages;
create policy teacher_pct_write on teacher_percentages for all
  using (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'))
  with check (branch_id = auth_branch_id() and auth_role() in ('DIREKTOR','ADMIN'));

-- Audit logs: read-only, DIREKTOR sees all, ADMIN sees own branch
drop policy if exists audit_select on audit_logs;
create policy audit_select on audit_logs for select
  using (auth_role() = 'DIREKTOR' or (auth_role() = 'ADMIN' and branch_id = auth_branch_id()));

-- No client-side insert/update/delete on audit_logs (server/trigger only via security definer)
drop policy if exists audit_no_write on audit_logs;
create policy audit_no_write on audit_logs for all
  using (false) with check (false);

-- ============================================================================
-- Seed default branch (idempotent)
-- ============================================================================
insert into branches (id, name, address)
select '00000000-0000-0000-0000-000000000001', 'Bosh filial', 'Toshkent'
where not exists (select 1 from branches);
