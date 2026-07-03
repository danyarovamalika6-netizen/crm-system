-- ============================================================================
-- Legacy-compatible app_state table for the remaining UI state
-- ============================================================================
alter table profiles add column if not exists password_hash text;

create table if not exists app_state (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function fn_touch_updated_at_app_state() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_touch_app_state on app_state;
create trigger trg_touch_app_state
before update on app_state
for each row execute function fn_touch_updated_at_app_state();
