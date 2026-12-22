-- ============================================================================
-- Roli Makeover & Beauty Salon — 0006_data_api_grants
-- The RLS policies in 0002 already describe exactly who may read what, but
-- Postgres table privileges are the outer gate: without SELECT grants the
-- anon/authenticated Data-API roles are denied before RLS applies. This
-- migration adds least-privilege grants that match the 0002 policies:
--   anon          → public content tables only (RLS still filters rows)
--   authenticated → the above + own-row tables (profiles/bookings/reviews)
-- admin_allowlist and error_logs deliberately receive NO client grants.
-- ============================================================================

grant select on table
  public.service_categories,
  public.services,
  public.portfolio_categories,
  public.portfolio_images,
  public.site_settings,
  public.website_reviews
to anon, authenticated;

grant select on table
  public.customer_profiles,
  public.booking_requests,
  public.review_photos,
  public.admin_audit_log
to authenticated;

-- Customer profiles: owners insert/update their own row (RLS-checked).
grant insert, update on table public.customer_profiles to authenticated;
