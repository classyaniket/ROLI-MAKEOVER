-- ============================================================================
-- Roli Makeover & Beauty Salon — 0001_init_schema
-- Relational schema: admin allowlist, customer profiles, services, portfolio,
-- bookings, reviews, settings, audit log. Content tables start EMPTY.
-- Run in the Supabase SQL editor (or `supabase db push`) in order.
-- ============================================================================

-- ── Helpers ──────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Admin allowlist ──────────────────────────────────────────────────────────
-- Phone numbers here are IDENTITY/ALLOWLIST identifiers only — never
-- passwords. Authentication always requires Supabase phone-OTP verification
-- of the device that actually owns the number.

create table if not exists public.admin_allowlist (
  id          uuid primary key default gen_random_uuid(),
  phone_e164  text not null unique check (phone_e164 ~ '^\+[1-9]\d{9,14}$'),
  label       text not null check (char_length(label) between 1 and 120),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  created_by  text not null default 'migration'
);

comment on table public.admin_allowlist is
  'Exactly two owner-level admin identities are seeded. Adding a row requires direct database access — there is no self-service path.';

-- ── Customer profiles (optional customer sign-in) ────────────────────────────

create table if not exists public.customer_profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  phone_e164   text not null unique check (phone_e164 ~ '^\+[1-9]\d{9,14}$'),
  display_name text check (display_name is null or char_length(display_name) between 1 and 100),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists customer_profiles_updated_at on public.customer_profiles;
create trigger customer_profiles_updated_at
  before update on public.customer_profiles
  for each row execute function public.set_updated_at();

-- ── Service categories & services ────────────────────────────────────────────

create table if not exists public.service_categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 80),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists service_categories_updated_at on public.service_categories;
create trigger service_categories_updated_at
  before update on public.service_categories
  for each row execute function public.set_updated_at();

create table if not exists public.services (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid references public.service_categories (id) on delete set null,
  name             text not null check (char_length(name) between 1 and 120),
  description      text not null default '' check (char_length(description) <= 2000),
  price            numeric(10, 2) not null check (price >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  image_path       text,
  is_active        boolean not null default true,
  display_order    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists services_updated_at on public.services;
create trigger services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

create index if not exists services_category_idx on public.services (category_id);
create index if not exists services_active_order_idx on public.services (is_active, display_order);

-- ── Portfolio categories & images ────────────────────────────────────────────

create table if not exists public.portfolio_categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 80),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists portfolio_categories_updated_at on public.portfolio_categories;
create trigger portfolio_categories_updated_at
  before update on public.portfolio_categories
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_images (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid references public.portfolio_categories (id) on delete set null,
  image_path    text not null,
  caption       text not null default '' check (char_length(caption) <= 300),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists portfolio_images_updated_at on public.portfolio_images;
create trigger portfolio_images_updated_at
  before update on public.portfolio_images
  for each row execute function public.set_updated_at();

create index if not exists portfolio_images_category_idx on public.portfolio_images (category_id);
create index if not exists portfolio_images_active_order_idx on public.portfolio_images (is_active, display_order);

-- ── Booking / enquiry requests ───────────────────────────────────────────────
-- A booking is a REQUEST until the salon confirms it. Service name and the
-- displayed price are snapshotted so later price edits never rewrite history.

create type public.booking_status as enum ('new', 'contacted', 'accepted', 'declined', 'completed');

create table if not exists public.booking_requests (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid references auth.users (id) on delete set null,
  customer_name          text not null check (char_length(customer_name) between 1 and 100),
  customer_phone         text not null check (customer_phone ~ '^\+[1-9]\d{9,14}$'),
  service_id             uuid references public.services (id) on delete set null,
  service_name_snapshot  text not null check (char_length(service_name_snapshot) between 1 and 120),
  price_snapshot         numeric(10, 2) not null default 0 check (price_snapshot >= 0),
  price_display_snapshot text not null default '—',
  preferred_at           text check (preferred_at is null or char_length(preferred_at) <= 80),
  message                text check (message is null or char_length(message) <= 1000),
  status                 public.booking_status not null default 'new',
  source                 text not null default 'website' check (source in ('website', 'whatsapp')),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

drop trigger if exists booking_requests_updated_at on public.booking_requests;
create trigger booking_requests_updated_at
  before update on public.booking_requests
  for each row execute function public.set_updated_at();

create index if not exists booking_requests_created_idx on public.booking_requests (created_at desc);
create index if not exists booking_requests_user_idx on public.booking_requests (user_id);
create index if not exists booking_requests_status_idx on public.booking_requests (status);

-- ── Website reviews ──────────────────────────────────────────────────────────
-- Every submission starts 'pending'. Photos live in a private bucket until
-- the review is approved.

create type public.review_status as enum ('pending', 'approved', 'rejected', 'hidden');

create table if not exists public.website_reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users (id) on delete set null,
  display_name  text not null check (char_length(display_name) between 1 and 60),
  rating        smallint not null check (rating between 1 and 5),
  feedback      text not null check (char_length(feedback) between 1 and 2000),
  service_name  text check (service_name is null or char_length(service_name) <= 120),
  status        public.review_status not null default 'pending',
  is_featured   boolean not null default false,
  consent       boolean not null default false check (consent = true),
  moderated_at  timestamptz,
  moderated_by  text,
  moderation_note text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists website_reviews_updated_at on public.website_reviews;
create trigger website_reviews_updated_at
  before update on public.website_reviews
  for each row execute function public.set_updated_at();

create index if not exists website_reviews_status_idx on public.website_reviews (status, created_at desc);

create table if not exists public.review_photos (
  id         uuid primary key default gen_random_uuid(),
  review_id  uuid not null references public.website_reviews (id) on delete cascade,
  image_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists review_photos_review_idx on public.review_photos (review_id);

-- ── Site settings (key/value, public-facing content only) ────────────────────
-- Never store secrets here — secrets belong in environment variables.

create table if not exists public.site_settings (
  key        text primary key check (key ~ '^[a-z0-9_]{1,64}$'),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ── Admin audit log ──────────────────────────────────────────────────────────

create table if not exists public.admin_audit_log (
  id            uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users (id) on delete set null,
  admin_phone   text,
  action        text not null check (char_length(action) between 1 and 64),
  entity        text not null check (char_length(entity) between 1 and 64),
  entity_id     text,
  details       jsonb not null default '{}',
  created_at    timestamptz not null default now()
);

create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

-- ── Admin check function ─────────────────────────────────────────────────────
-- security definer: lets the authenticated session prove "my phone is on the
-- allowlist" without exposing the allowlist table to clients.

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
      and u.phone is not null
      and (
        regexp_replace(u.phone, '\D', '', 'g') = regexp_replace(a.phone_e164, '\D', '', 'g')
        or right(regexp_replace(u.phone, '\D', '', 'g'), 10)
           = right(regexp_replace(a.phone_e164, '\D', '', 'g'), 10)
      )
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ── Seed: exactly two admin identities (identifiers, not credentials) ────────

insert into public.admin_allowlist (phone_e164, label, created_by) values
  ('+917503776772', 'Main admin / website creator', 'migration'),
  ('+918447231289', 'Salon owner admin', 'migration')
on conflict (phone_e164) do nothing;

-- ── Seed: default public-facing settings (business-supplied values only) ────

insert into public.site_settings (key, value, updated_by) values
  ('business_name',        '"Roli Makeover & Beauty Salon"'::jsonb, 'migration'),
  ('logo_path',            '""'::jsonb, 'migration'),
  ('headline',             '"Beauty, crafted just for you"'::jsonb, 'migration'),
  ('tagline',              '"Roli Makeover & Beauty Salon — Ghaziabad"'::jsonb, 'migration'),
  ('cta_label',            '"Book Now"'::jsonb, 'migration'),
  ('intro_heading',        '"Welcome to Roli Makeover & Beauty Salon"'::jsonb, 'migration'),
  ('intro_text',           '"Roli Makeover & Beauty Salon is a beauty salon in Ghaziabad, Uttar Pradesh. Browse our services and portfolio, read reviews from our customers, and send a booking request — the salon will confirm availability with you directly."'::jsonb, 'migration'),
  ('footer_note',          '""'::jsonb, 'migration'),
  ('hero_image_path',      '""'::jsonb, 'migration'),
  ('artist_image_path',    '""'::jsonb, 'migration'),
  ('artist_name',          '""'::jsonb, 'migration'),
  ('artist_bio',           '""'::jsonb, 'migration'),
  ('contact_phone',        '"076785 08603"'::jsonb, 'migration'),
  ('address',              '"23, Vijant Thapar Main Road, Shital Vihar, Khora Colony, Ghaziabad, 201020, Noida, Uttar Pradesh 201301, India"'::jsonb, 'migration'),
  ('google_maps_url',      '"https://www.google.com/maps/search/?api=1&query=23%2C%20Vijant%20Thapar%20Main%20Road%2C%20Shital%20Vihar%2C%20Khora%20Colony%2C%20Ghaziabad%2C%20201020%2C%20Noida%2C%20Uttar%20Pradesh%20201301%2C%20India"'::jsonb, 'migration'),
  ('google_review_url',    '""'::jsonb, 'migration'),
  ('whatsapp_booking_number', '""'::jsonb, 'migration'),
  ('opening_time',         '""'::jsonb, 'migration'),
  ('closing_time',         '"22:00"'::jsonb, 'migration'),
  ('instagram_1',          '"https://www.instagram.com/itz_roli1/"'::jsonb, 'migration'),
  ('instagram_2',          '"https://www.instagram.com/makeupbyroli01/"'::jsonb, 'migration')
on conflict (key) do nothing;
