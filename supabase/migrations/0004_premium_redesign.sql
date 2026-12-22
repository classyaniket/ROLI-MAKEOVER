-- ============================================================================
-- Roli Makeover & Beauty Salon — 0004_premium_redesign
--   1. services.price becomes nullable → public site shows “Contact for details”
--      until the salon publishes a verified price (no invented prices).
--   2. Seed the exact 21-service list supplied by the business (idempotent:
--      existing rows with the same name are left untouched).
--   3. New hero/artist identity settings (role, experience, location line,
--      portrait crop/position controls).
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ── 1. Nullable prices ──────────────────────────────────────────────────────

alter table public.services alter column price drop not null;
alter table public.services drop constraint if exists services_price_check;
alter table public.services
  add constraint services_price_check check (price is null or price >= 0);

-- ── 2. The exact 21 services supplied by the business ───────────────────────
-- Names are used verbatim (no renames / merges / additions / omissions).
-- price and duration stay NULL until the salon verifies them.
-- image_path points at the illustrative Arena-generated visual bundled in
-- public/assets/services/ — replaceable later from Admin → Services.

insert into public.services (name, description, price, duration_minutes, image_path, is_active, display_order)
select v.name, v.description, null, null, v.image_path, true, v.ord
from (values
  ('Airbrush make-up',           'A flawless, even finish with professional airbrush technique for a smooth look that photographs beautifully.', '/assets/services/airbrush-make-up.jpg', 1),
  ('Beauty makeovers',           'A complete refresh with makeup, hair and styling tailored to your features for a special occasion.',                 '/assets/services/beauty-makeovers.jpg', 2),
  ('Body waxing',                'Smooth, careful waxing with clean technique and aftercare guidance for comfortable results.',                        '/assets/services/body-waxing.jpg', 3),
  ('Bridal make-up',              'Your bridal look planned in advance with a trial option, designed to last through the ceremony and photographs.',   '/assets/services/bridal-make-up.jpg', 4),
  ('Brow shaping',               'Brows shaped to suit your face with tidy definition and a clean, balanced finish.',                                 '/assets/services/brow-shaping.jpg', 5),
  ('Clean makeup',               'Fresh, minimal makeup that lets your natural features show — a light everyday look, done properly.',                 '/assets/services/clean-makeup.jpg', 6),
  ('Clinical make-up',           'Neat, professional makeup for medical and clinical settings, applied with a focus on comfort and a polished look.',  '/assets/services/clinical-make-up.jpg', 7),
  ('Eyebrow threading',          'Precise eyebrow threading for clean shaping and tidy lines, done carefully to suit your brow shape.',                '/assets/services/eyebrow-threading.jpg', 8),
  ('Eyelash enhancements',       'Lash curling, tinting and lifting options to open up the eyes with a natural-looking finish.',                       '/assets/services/eyelash-enhancements.jpg', 9),
  ('Eyelash extensions',         'Individual lash extensions applied with care for a fuller, longer lash line — choose from classic and volume sets.', '/assets/services/eyelash-extensions.jpg', 10),
  ('Eye make-up',                'Eyeshadow, liner and blending looks from soft daytime definition to bold evening drama.',                            '/assets/services/eye-make-up.jpg', 11),
  ('Face painting',              'Fun, colourful face painting for parties and events, with designs for children and adults alike.',                    '/assets/services/face-painting.jpg', 12),
  ('Fashion show makeup',        'Editorial, camera-ready makeup created for runway and fashion-show pacing and lighting.',                            '/assets/services/fashion-show-makeup.jpg', 13),
  ('Hairstyling',                'Cuts, blowouts and event styling — from sleek finishes to soft waves and traditional updos.',                        '/assets/services/hairstyling.jpg', 14),
  ('Hair treatments',            'Conditioning and care treatments chosen for your hair type to restore softness and shine.',                          '/assets/services/hair-treatments.jpg', 15),
  ('Makeovers',                  'A full before-and-after makeover combining hair and makeup for a completely new look.',                              '/assets/services/makeovers.jpg', 16),
  ('Makeup classes',             'Hands-on makeup lessons covering everyday technique, product choice and application tips you can use at home.',        '/assets/services/makeup-classes.jpg', 17),
  ('Performance make-up',        'Stage and performance makeup built to read clearly under lights and hold through long shows.',                         '/assets/services/performance-make-up.jpg', 18),
  ('Photography make-up',        'Makeup designed for the camera — balanced for flash, natural light and close-up portraits.',                          '/assets/services/photography-make-up.jpg', 19),
  ('Skin care',                  'Cleansing, exfoliating and pampering facials tailored to your skin for a fresh, radiant finish.',                    '/assets/services/skin-care.jpg', 20),
  ('Special occasion makeup',    'Party, festival and celebration makeup to match your outfit and the moment — polished and long-lasting.',             '/assets/services/special-occasion-makeup.jpg', 21)
) as v(name, description, image_path, ord)
where not exists (
  select 1 from public.services s where s.name = v.name
);

-- ── 3. New identity / hero settings ─────────────────────────────────────────

insert into public.site_settings (key, value, updated_by) values
  ('artist_role',            '"Makeup Artist & Beauty Professional"'::jsonb, 'migration'),
  ('artist_experience',      '"10+"'::jsonb, 'migration'),
  ('location_line',          '"Shital Vihar, Khora Colony, Ghaziabad"'::jsonb, 'migration'),
  ('artist_image_position',  '"50% 20%"'::jsonb, 'migration'),
  ('artist_image_zoom',      '"1"'::jsonb, 'migration')
on conflict (key) do nothing;

-- Fill the artist name only while it is still unset, so admin edits are never
-- overwritten on a re-run.
update public.site_settings
set value = '"Roli Rathour"'::jsonb, updated_by = 'migration', updated_at = now()
where key = 'artist_name' and value = '""'::jsonb;
