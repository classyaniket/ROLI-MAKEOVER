-- ============================================================================
-- Roli Makeover & Beauty Salon — 0005_email_auth_admins_error_logs
-- Phone-OTP authentication is retired. From now on:
--   1. THE TWO ADMINS are identified by VERIFIED EMAIL in admin_allowlist
--      (email + role columns). is_admin() proves membership inside Postgres
--      from the authenticated user's confirmed email — never from the client.
--      No RLS policies exist on admin_allowlist, so anon/authenticated
--      clients cannot read or modify it; only the service role can.
--   2. customer_profiles gain email + display_name synced from auth.users
--      by triggers (email/password signups AND Google OAuth both land here).
--   3. admin_audit_log gains admin_email (admin_phone kept for history).
--   4. NEW error_logs table for the centralized error logging system.
--      RLS: admins read; writes happen ONLY server-side via the service
--      role (validated /api/client-error route + server logger), so log
--      contents are never writable or readable by visitors.
-- Existing content (services, portfolio, bookings, reviews, settings) is
-- untouched. Run in order after 0004 (SQL editor or `supabase db push`).
-- ALSO REQUIRED (dashboard, one-time): Authentication → Providers →
-- Email enabled, Phone DISABLED; Google provider configured with the
-- project's OAuth client; Site URL + redirect allow-list set to the
-- production domain, localhost, and Vercel preview origins (see README).
-- ============================================================================

-- ── 1. Admin allowlist: phone → verified email + role ───────────────────────

alter table public.admin_allowlist
  add column if not exists email text,
  add column if not exists role text not null default 'admin';

-- Legacy phone column must tolerate NULLs before the email rows are seeded.
alter table public.admin_allowlist alter column phone_e164 drop not null;

alter table public.admin_allowlist drop constraint if exists admin_allowlist_role_check;
alter table public.admin_allowlist
  add constraint admin_allowlist_role_check check (role in ('admin'));

-- Map the two seeded phone identities to their email identities.
update public.admin_allowlist set
  email = case phone_e164
    when '+917503776772' then 'rolirathour786@gmail.com'
    when '+918447231289' then 'mrtau52@gmail.com'
    else email
  end,
  label = case phone_e164
    when '+917503776772' then 'Main admin / website creator'
    when '+918447231289' then 'Salon owner admin'
    else label
  end
where email is null and phone_e164 is not null;

-- Any legacy rows that did not map are retired (exactly two admins exist).
update public.admin_allowlist set is_active = false where email is null;

-- Unique index first so the upsert below can infer its conflict target.
create unique index if not exists admin_allowlist_email_uidx
  on public.admin_allowlist (email);

-- Seed exactly the two authorised admin emails (identifiers, not credentials).
insert into public.admin_allowlist (email, role, label, is_active, created_by) values
  ('rolirathour786@gmail.com', 'admin', 'Main admin / website creator', true, 'migration-0005'),
  ('mrtau52@gmail.com',        'admin', 'Salon owner admin',            true, 'migration-0005')
on conflict (email) do update
  set is_active = true, role = 'admin', label = excluded.label;

-- Only the two authorised emails may be active admins.
update public.admin_allowlist
set is_active = false
where email not in ('rolirathour786@gmail.com', 'mrtau52@gmail.com');

-- Phone identity column is gone for good.
alter table public.admin_allowlist drop column if exists phone_e164;

alter table public.admin_allowlist alter column email set not null;
alter table public.admin_allowlist drop constraint if exists admin_allowlist_email_key;
alter table public.admin_allowlist
  add constraint admin_allowlist_email_key unique (email);
alter table public.admin_allowlist drop constraint if exists admin_allowlist_email_format;
alter table public.admin_allowlist
  add constraint admin_allowlist_email_format
  check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');

comment on table public.admin_allowlist is
  'Exactly two authorised admin email identities. Rows are managed only via direct database/service-role access — no self-service path. is_admin() additionally requires a verified (confirmed) auth email, so email/password and Google sign-ins obey identical rules.';

-- Harden table privileges: clients get nothing, service role manages rows.
revoke all on table public.admin_allowlist from anon, authenticated;
grant select, insert, update, delete on table public.admin_allowlist to service_role;

-- ── is_admin(): verified-email membership, evaluated inside Postgres ────────

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select exists (
    select 1
    from public.admin_allowlist a
    join auth.users u on u.id = auth.uid()
    where a.is_active
      and a.role = 'admin'
      and u.email_confirmed_at is not null
      and u.email is not null
      and lower(u.email) = a.email
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ── 2. Customer profiles: email identity synced from auth.users ─────────────

alter table public.customer_profiles
  add column if not exists email text;

-- Phone is no longer an identity (kept nullable only so legacy rows survive).
alter table public.customer_profiles alter column phone_e164 drop not null;

update public.customer_profiles p
set email = lower(u.email),
    display_name = coalesce(
      p.display_name,
      nullif(u.raw_user_meta_data ->> 'full_name', ''),
      nullif(u.raw_user_meta_data ->> 'name', ''),
      split_part(lower(u.email), '@', 1)
    )
from auth.users u
where u.id = p.id and p.email is null and u.email is not null;

alter table public.customer_profiles drop constraint if exists customer_profiles_email_format;
alter table public.customer_profiles
  add constraint customer_profiles_email_format
  check (email is null or (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

create unique index if not exists customer_profiles_email_key
  on public.customer_profiles (email)
  where email is not null;

-- New accounts (email/password or Google) get a profile automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.customer_profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      case when new.email is not null then split_part(lower(new.email), '@', 1) end
    )
  )
  on conflict (id) do update
    set email = coalesce(excluded.email, public.customer_profiles.email),
        display_name = coalesce(public.customer_profiles.display_name, excluded.display_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep the profile email in step if the account email ever changes.
create or replace function public.sync_customer_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.customer_profiles
  set email = lower(new.email)
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sync_customer_profile_email();

-- ── 3. Audit log: record the admin email alongside legacy phone ─────────────

alter table public.admin_audit_log
  add column if not exists admin_email text;

update public.admin_audit_log l
set admin_email = lower(u.email)
from auth.users u
where u.id = l.admin_user_id and l.admin_email is null and u.email is not null;

create index if not exists admin_audit_log_admin_email_idx
  on public.admin_audit_log (admin_email);

-- ── 4. Centralized error logs (admins only) ──────────────────────────────────

create table if not exists public.error_logs (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  category    text not null check (category in ('frontend', 'api', 'auth', 'database', 'admin', 'server')),
  level       text not null default 'error' check (level in ('error', 'warning')),
  message     text not null check (char_length(message) between 1 and 1000),
  path        text check (path is null or char_length(path) <= 300),
  method      text check (method is null or char_length(method) <= 10),
  status_code integer check (status_code is null or status_code between 100 and 599),
  user_id     uuid references auth.users (id) on delete set null,
  user_agent  text check (user_agent is null or char_length(user_agent) <= 300),
  details     jsonb not null default '{}'::jsonb
);

comment on table public.error_logs is
  'Centralized application error log. Written only by the server (service role) via the validated logging API; readable only by the two verified-email admins (is_admin RLS). Never expose contents on visitor-facing pages.';

create index if not exists error_logs_created_idx on public.error_logs (created_at desc);
create index if not exists error_logs_category_idx on public.error_logs (category, created_at desc);

alter table public.error_logs enable row level security;

drop policy if exists "error logs: admin read" on public.error_logs;
create policy "error logs: admin read"
  on public.error_logs for select
  to authenticated
  using (public.is_admin());

-- No insert/update/delete policies for anon or authenticated clients:
-- all writes go through the server-side service-role logger.
revoke all on table public.error_logs from anon, authenticated;
grant select, insert, delete on table public.error_logs to service_role;
