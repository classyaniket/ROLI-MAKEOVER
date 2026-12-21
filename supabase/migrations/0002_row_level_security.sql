-- ============================================================================
-- Roli Makeover & Beauty Salon — 0002_row_level_security
-- Least-privilege policies. Public may READ only approved/active content.
-- All writes to content go through the server (service role) after the
-- admin allowlist check; RLS is the second line of defence.
-- ============================================================================

alter table public.admin_allowlist enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.portfolio_categories enable row level security;
alter table public.portfolio_images enable row level security;
alter table public.booking_requests enable row level security;
alter table public.website_reviews enable row level security;
alter table public.review_photos enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_audit_log enable row level security;

-- admin_allowlist: NO policies → invisible to anon & authenticated clients.
-- Readable only by the service role and the security-definer is_admin() fn.

-- ── Customer profiles: owners only ───────────────────────────────────────────

create policy "profiles: read own"
  on public.customer_profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles: insert own"
  on public.customer_profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles: update own"
  on public.customer_profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ── Services: public reads active content; admins manage ─────────────────────

create policy "service categories: public read active"
  on public.service_categories for select
  using (is_active = true);

create policy "service categories: admin manage"
  on public.service_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "services: public read active"
  on public.services for select
  using (is_active = true);

create policy "services: admin manage"
  on public.services for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── Portfolio ────────────────────────────────────────────────────────────────

create policy "portfolio categories: public read active"
  on public.portfolio_categories for select
  using (is_active = true);

create policy "portfolio categories: admin manage"
  on public.portfolio_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "portfolio images: public read active"
  on public.portfolio_images for select
  using (is_active = true);

create policy "portfolio images: admin manage"
  on public.portfolio_images for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── Bookings: customers see ONLY their own; admins see all.
-- No insert policy for anon/authenticated → inserts happen server-side only,
-- after validation and rate limiting. ─────────────────────────────────────────

create policy "bookings: read own"
  on public.booking_requests for select
  to authenticated
  using (user_id = auth.uid());

create policy "bookings: admin read"
  on public.booking_requests for select
  to authenticated
  using (public.is_admin());

create policy "bookings: admin update"
  on public.booking_requests for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "bookings: admin delete"
  on public.booking_requests for delete
  to authenticated
  using (public.is_admin());

-- ── Reviews: public sees approved only; submitters see their own.
-- No insert policy → server creates every review as 'pending'. ───────────────

create policy "reviews: public read approved"
  on public.website_reviews for select
  using (status = 'approved');

create policy "reviews: read own"
  on public.website_reviews for select
  to authenticated
  using (user_id = auth.uid());

create policy "reviews: admin read"
  on public.website_reviews for select
  to authenticated
  using (public.is_admin());

create policy "reviews: admin moderate"
  on public.website_reviews for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "reviews: admin delete"
  on public.website_reviews for delete
  to authenticated
  using (public.is_admin());

-- Review photos: private until approval (public approved photos are served
-- through short-lived signed URLs created server-side).

create policy "review photos: admin read"
  on public.review_photos for select
  to authenticated
  using (public.is_admin());

create policy "review photos: owner read"
  on public.review_photos for select
  to authenticated
  using (exists (
    select 1 from public.website_reviews r
    where r.id = review_id and r.user_id = auth.uid()
  ));

create policy "review photos: admin delete"
  on public.review_photos for delete
  to authenticated
  using (public.is_admin());

-- ── Site settings: public read (all values are public-facing content),
-- admin-only writes. Secrets never live here. ────────────────────────────────

create policy "settings: public read"
  on public.site_settings for select
  using (true);

create policy "settings: admin write"
  on public.site_settings for insert
  to authenticated
  with check (public.is_admin());

create policy "settings: admin update"
  on public.site_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── Audit log: admins read; writes are server-side (service role) ────────────

create policy "audit: admin read"
  on public.admin_audit_log for select
  to authenticated
  using (public.is_admin());

create policy "audit: admin insert"
  on public.admin_audit_log for insert
  to authenticated
  with check (public.is_admin());
