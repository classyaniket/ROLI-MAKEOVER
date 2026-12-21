-- ============================================================================
-- Roli Makeover & Beauty Salon — 0003_storage
-- Buckets:
--   site-media     — public (hero, logo, artist, service & portfolio images)
--   review-photos  — PRIVATE until the review is approved; served via
--                    short-lived signed URLs created on the server.
-- Uploads always happen server-side after the admin allowlist check, so no
-- write policies are granted to anon/authenticated clients.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Public read for approved, explicitly-public media.
drop policy if exists "site-media public read" on storage.objects;
create policy "site-media public read"
  on storage.objects for select
  using (bucket_id = 'site-media');

-- Private review photos: admins only (plus owners via table-level policy on
-- review_photos — object-level read stays restricted to admins).
drop policy if exists "review-photos admin read" on storage.objects;
create policy "review-photos admin read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'review-photos' and public.is_admin());

-- No INSERT/UPDATE/DELETE policies for anon or authenticated → only the
-- service-role client (server routes) can write objects.
