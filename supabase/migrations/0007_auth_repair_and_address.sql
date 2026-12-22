-- ============================================================================
-- Roli Makeover & Beauty Salon — 0007_auth_repair_and_address
-- Additive and idempotent. Deletes nothing and never touches auth.users.
-- ============================================================================

-- ── 1. Server grants ────────────────────────────────────────────────────────
-- The server writes with the service role, but that role had no privileges on
-- these tables. Bookings, reviews, the dashboard and the audit log all failed
-- with "permission denied" (bypassing RLS does not bypass table grants).

grant select, insert, update, delete on table
  public.service_categories,
  public.services,
  public.portfolio_categories,
  public.portfolio_images,
  public.site_settings,
  public.booking_requests,
  public.website_reviews,
  public.review_photos,
  public.customer_profiles
to service_role;

-- The audit log is append-only, even for the server.
grant select, insert on table public.admin_audit_log to service_role;

-- ── 2. Photos of APPROVED reviews ───────────────────────────────────────────
-- The public reviews query joins review_photos, so without this grant the whole
-- query fails and no review is shown. Files stay in a private bucket.

grant select on table public.review_photos to anon;

drop policy if exists "review photos: public read approved" on public.review_photos;
create policy "review photos: public read approved"
  on public.review_photos for select
  using (exists (
    select 1 from public.website_reviews r
    where r.id = review_id and r.status = 'approved'
  ));

-- ── 3. Profiles for accounts that already existed ───────────────────────────
-- The sign-up trigger only sees new accounts. Accounts created before 0005 have
-- a login but no profile. The primary key guarantees one profile per account.

insert into public.customer_profiles (id, email, display_name)
select
  u.id,
  lower(u.email),
  left(coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    split_part(lower(u.email), '@', 1)
  ), 100)
from auth.users u
where u.email is not null
on conflict do nothing;

-- Profile emails are copied from auth.users by triggers. If customers could
-- write them, one could claim another person's address and (because the column
-- is unique) block that person from registering.
revoke insert, update on table public.customer_profiles from authenticated;
grant update (display_name) on table public.customer_profiles to authenticated;

-- ── 4. Corrected shop address ───────────────────────────────────────────────
-- Only replaces the originally seeded values, never a later dashboard edit.

update public.site_settings
set value = '"23, Vijant Thapar Main Road, Shital Vihar, Khora Colony, Ghaziabad, Uttar Pradesh 201020, India"'::jsonb,
    updated_by = 'migration-0007', updated_at = now()
where key = 'address' and updated_by = 'migration';

update public.site_settings
set value = '"https://www.google.com/maps/search/?api=1&query=Roli%20Makeover%20%26%20Beauty%20Salon%2C%2023%2C%20Vijant%20Thapar%20Main%20Road%2C%20Shital%20Vihar%2C%20Khora%20Colony%2C%20Ghaziabad%2C%20Uttar%20Pradesh%20201020%2C%20India"'::jsonb,
    updated_by = 'migration-0007', updated_at = now()
where key = 'google_maps_url' and updated_by = 'migration';
