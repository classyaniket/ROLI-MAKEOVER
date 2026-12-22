# Roli Makeover & Beauty Salon — Website

A production-minded website for **Roli Makeover & Beauty Salon** with a public site, guest
booking/enquiry flow that continues to WhatsApp, a moderated review system, and a
email-authenticated, server-authorised admin dashboard.

Built with Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres, Auth,
Storage).

---

## Feature overview

**Public site (no account required to browse)**

- Home: replaceable hero image, **RM monogram** branding, editable artist identity
  (name, role line, “10+ Years of Experience”, location line), owner portrait with
  crop/position controls (polished monogram placeholder when absent — never a fake AI
  portrait), intro, service preview, portfolio preview, approved-review preview,
  contact/location/social band.
- Services: admin-managed categories & services (exact name, description, optional
  price/duration/image, active state, display order). Seeded with the business's
  **exact 21 services**; prices stay blank → **“Contact for details”** until verified.
- Portfolio: admin-managed categories & photos with lightbox. Starts **empty**.
- Reviews: guest submissions (display name, stars, text, optional service, up to 3 photos,
  explicit consent). All new reviews are **pending** until approved. Google review link is a
  separate, admin-configured button.
- About/Contact: owner name (Roli Rathour), role, experience, editable profile text,
  artist portrait, address, phone, hours, map link, both Instagram accounts.
- Privacy policy & terms pages.

**Booking flow (Book Now → WhatsApp)**

1. “Book Now” on a service opens the booking modal prefilled with that **exact service name
   and currently displayed price**.
2. The customer enters name + phone (guest) or is prefilled (signed-in), plus optional
   preferred date/time and note, and consents to the privacy notice.
3. The request is saved server-side with a **snapshot** of the service name and displayed
   price (later price edits never rewrite history), status `new` — a _request_, never a
   confirmation.
4. WhatsApp opens (`wa.me/<number>?text=…`) with the message prefilled; the customer taps
   **Send**. Nothing is ever sent automatically. If the popup is blocked, a visible
   “Open WhatsApp” fallback link is shown. If no WhatsApp number is configured, the request
   is still saved and the public contact number is offered instead.
5. The WhatsApp destination is the admin-editable **“WhatsApp booking number”** setting —
   separate from the public display phone. No number is hardcoded.

**Customer sign-in (optional)**

- Email + password registration/sign-in (`/auth/register`, `/auth/login`) with email
  verification, “forgot password” reset emails, and **Continue with Google** OAuth.
  Profiles (name + email) are created by a database trigger on the customer's own row.
- Signed-in customers see **only their own** booking requests (enforced by RLS).
- Public browsing and guest bookings never require an account.

**Admin dashboard** (`/admin`, discreet footer link only)

- Exactly **two allowlisted admin emails** (seeded by migration `0005`, server-side enforced):
  1. Main admin / website creator — `rolirathour786@gmail.com`
  2. Salon owner admin — `mrtau52@gmail.com`
- Email/password (or Google) sign-in via Supabase Auth; the **verified** account email is
  checked against the `admin_allowlist` table **server-side on every admin page and every
  admin API** (`requireAdmin()` → security-definer `is_admin()` RPC with a direct
  service-role allowlist fallback). Registering with any other email creates a normal
  customer — there is no admin self-registration and no client-side-only check.
- Manage categories, services (name, description, image with preview, order, optional
  price — blank shows “Contact for details”), portfolio, bookings (internal statuses
  `new / contacted / accepted / declined / completed`), review moderation
  (approve/reject/hide/feature/delete), site settings (brand text, artist identity,
  contact, hours, links, WhatsApp number), media (hero/logo/artist with
  **preview-before-save** and portrait crop/position/zoom controls), and view the audit log.
- Destructive actions use confirmation dialogs; admin actions are written to
  `admin_audit_log`.

---

## Tech stack

| Layer      | Choice                                                                              |
| ---------- | ----------------------------------------------------------------------------------- |
| Framework  | Next.js 15 (App Router, RSC, route handlers), React 19                              |
| Language   | TypeScript (strict)                                                                 |
| Styling    | Tailwind CSS 3 + custom glassmorphism utilities                                     |
| Fonts      | Self-hosted via `@fontsource` (no build-time font CDN calls)                        |
| Database   | Supabase Postgres (SQL migrations + RLS)                                            |
| Auth       | Supabase Auth — email + password (+ Google OAuth); admin = verified-email allowlist |
| Storage    | Supabase Storage — `site-media` (public), `review-photos` (private)                 |
| Validation | Zod (client + server)                                                               |
| Tests      | Vitest + Testing Library (80 tests)                                                 |
| Quality    | ESLint (`next/core-web-vitals` + TS), Prettier, `tsc --noEmit`                      |

---

## Getting started (local)

```bash
npm install
cp .env.example .env.local   # fill in Supabase values (see below)
npm run dev                  # http://localhost:3000
```

Without Supabase configured the site still renders (public content shows empty states, the
hero uses the bundled placeholder) and admin/booking/review APIs answer with an explicit
_not configured_ error — **they never fail open**.

---

## Supabase setup

1. **Create a project** at <https://supabase.com>.
2. **Run the migrations in order** (SQL editor, or `supabase db push` with the CLI):
   - `supabase/migrations/0001_init_schema.sql` — tables, indexes, `is_admin()` function,
     tables/indexes, legacy `is_admin()` (rewritten by 0005), default site settings.
   - `supabase/migrations/0002_row_level_security.sql` — RLS policies.
   - `supabase/migrations/0003_storage.sql` — `site-media` (public) and `review-photos`
     (private) buckets + policies.
   - `supabase/migrations/0004_premium_redesign.sql` — nullable service prices
     (“Contact for details”), the exact **21-service seed**, and the artist identity /
     hero portrait settings. Idempotent — safe to re-run.
   - `supabase/migrations/0005_email_auth_admins_error_logs.sql` — **email-based admin
     allowlist** (exactly two verified-email admins; phone identity removed), verified-email
     `is_admin()`, customer-profile sync triggers, `admin_email` audit column, and the
     admin-only **`error_logs`** table for centralized logging.
3. **Configure Authentication** (Dashboard → Authentication):
   - **Providers → Email**: enabled, “Confirm email” **ON** (users verify via emailed link).
   - **Providers → Phone**: **disabled** — phone/OTP sign-in was removed entirely.
   - **Providers → Google** (optional but recommended): create a Google OAuth client
     (Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Web client) with
     redirect URI `https://<PROJECT_REF>.supabase.co/auth/v1/callback`, then paste its
     Client ID/Secret here and enable the provider. The “Continue with Google” button
     works as soon as this is done; until then it shows a friendly “not available yet”
     message. No secret is ever needed in this repo.
   - **URL Configuration**: Site URL = your production origin (e.g.
     `https://roli-makeover.vercel.app`); redirect allow-list must include
     `<Site URL>/auth/callback`, `<Site URL>/auth/reset-password`, `http://localhost:3000/**`
     for local dev, and your Vercel preview pattern (e.g.
     `https://**-aniket-c736.vercel.app/**`) so preview deployments can sign in.
4. **Environment variables** (`.env.local`, see `.env.example` — never commit real values):

   | Variable                        | Where                                                                 |
   | ------------------------------- | --------------------------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | Settings → API                                                        |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API (anon)                                                 |
   | `SUPABASE_SERVICE_ROLE_KEY`     | Settings → API (service role) — **server only, never `NEXT_PUBLIC_`** |
   | `NEXT_PUBLIC_SITE_URL`          | canonical site URL                                                    |

5. **Restart the dev server** after setting env vars.

### How the two admins are allowlisted

- Migration `0005` seeds **exactly two rows** in `public.admin_allowlist` with `role='admin'`:
  `rolirathour786@gmail.com` and `mrtau52@gmail.com` — _identity identifiers_, never passwords.
  The old phone-identity column is dropped; any other legacy rows are deactivated.
- Authentication is **email + password** (email verification required) or **Google OAuth**.
  Both produce a session whose email is _confirmed_ (`email_confirmed_at`), which is what
  the authorisation checks — so both sign-in methods obey identical admin rules.
- After sign-in, `requireAdmin()` proves membership server-side:
  `public.is_admin()` (security definer — joins the session user to the allowlist on the
  lower-cased, confirmed email without exposing the table to clients) with a direct
  service-role read as fallback. Failure modes fail closed
  (401 unauthenticated / 403 not allowlisted or unverified / 503 not configured).
- A third email that registers/signs in is treated as a normal customer and is rejected on
  every admin page and API (`tests/admin-auth.test.ts` covers this). Users cannot modify
  their own role: `admin_allowlist` has **no RLS policies** for anon/authenticated clients
  and table privileges are revoked from both roles — only the service role (direct
  database operations) can change it.
- First-time admin setup: each admin opens `/auth/register`, registers with their
  allowlisted email, chooses their **own** password, and confirms via the emailed link
  (or uses Continue with Google with that same Google account). From then on that
  verified email is an administrator everywhere — pages, APIs, storage and RLS.
- To add/rotate an admin, edit `admin_allowlist` directly in the database (audited ops
  practice) — there is **no self-registration path**.

### WhatsApp booking number

Admin dashboard → **Settings → WhatsApp booking number** (e.g. `919876543210` or
`+91 98765 43210`). It is normalised to plain international digits and validated
server-side. Empty by default: bookings are still saved and the WhatsApp step is replaced by
the public contact number. The public contact phone (`076785 08603`) is a separate setting.

### Business content pre-filled (all editable in the dashboard)

- Business name: Roli Makeover & Beauty Salon
- Address: 23, Vijant Thapar Main Road, Shital Vihar, Khora Colony, Ghaziabad, 201020,
  Noida, Uttar Pradesh 201301, India
- Phone: 076785 08603 · Hours: closing time 22:00 (“Closes 10 PM”) — **opening time left
  empty on purpose** (never invented; only verified values are displayed)
- Instagram: <https://www.instagram.com/itz_roli1/> and
  <https://www.instagram.com/makeupbyroli01/>
- Google review link: empty until an exact URL is supplied (never invented)
- Artist identity: Roli Rathour · Makeup Artist & Beauty Professional · 10+ years ·
  location line “Shital Vihar, Khora Colony, Ghaziabad” (all editable in
  **Settings → Artist & hero identity**)
- Services: the business's **exact 21 services** are seeded (no renames/merges/additions),
  each with a warm 1–2 sentence description and its own illustrative image under
  `public/assets/services/` — **no prices or durations are invented** (blank →
  “Contact for details”). Categories, portfolio and reviews: **start empty**.

The hero background is a generated, clearly replaceable placeholder at
`public/assets/hero-placeholder.jpg`; replace or override it from **Admin → Media**. The
**RM monogram** (`src/components/logo-mark.tsx`, favicon `public/rm-logo.svg`) is the
default branding and is replaced automatically when a logo is uploaded in
**Admin → Media → Logo**. No fake portfolio photos, AI-generated staff portraits,
testimonials or prices exist anywhere in the codebase.

---

## Security notes

- **Server-side authorisation everywhere**: every `/api/admin/*` handler and the dashboard
  layout call `requireAdmin()`; RLS is the second line of defence.
- **Secrets** live only in env vars; `site_settings` stores public-facing content only.
- **Sessions** are httpOnly cookies refreshed by middleware; validation is server-side
  (Zod) on both client and server.
- **Rate limits**: booking 10/hour/IP, reviews 5/hour/IP (in-memory sliding window — swap
  for a shared store when scaling horizontally), plus honeypot fields. Supabase Auth
  applies its own email/OTP rate limits provider-side.
- **Uploads**: server-validated (JPEG/PNG/WebP, ≤5 MB), randomised filenames, no
  user-controlled paths, buckets restrict MIME types.
- **Review photos** stay in a private bucket; the public sees them only via short-lived
  signed URLs after approval (dashboard uses 1-hour signed URLs).
- **PII**: customer phone numbers are never rendered in public pages or public API
  responses; customers can only read their own rows (RLS `user_id = auth.uid()`).
- **Audit log** for settings changes, content edits, moderation and booking status changes
  (records the admin **email**).
- **Centralized error logging**: frontend crashes, failed API calls, auth failures,
  database errors and admin-operation failures are captured server-side in the
  admin-only `error_logs` table (Admin → **Error log**). Entries are sanitized
  (secrets redacted, query strings stripped, sizes capped) and readable only via
  `is_admin()` RLS + the guarded admin API. Visitor pages only ever show clean
  messages (“Something went wrong. Please try again.”) — never stack traces, SQL
  errors or raw provider text. Logging failures are swallowed so they can never
  crash the site.
- This system is not claimed to be “unhackable” — it follows defence in depth and documents
  its trust boundaries.

---

## Scripts

```bash
npm run lint          # ESLint (next/core-web-vitals + typescript)
npm run typecheck     # tsc --noEmit
npm test              # Vitest (unit + component)
npm run format        # Prettier write
npm run check         # format:check + lint + typecheck + test
npm run build         # production build
```

### Tests

`tests/` covers the acceptance-critical behaviour:

- `admin-auth.test.ts` — verified-email allowlist enforcement: two admins allowed,
  third email denied server-side, unverified admin email denied, unconfigured fails
  closed (503), fallback path, inactive rows, case-insensitive matching.
- `auth-forms.test.tsx` — login/register validation, password visibility toggle,
  friendly (non-raw) auth error messages, verification-required flow.
- `error-log.test.ts` — diagnostic sanitization (secret redaction, query stripping)
  and the never-throws logging contract.
- `booking-modal.test.tsx` — Book Now carries service + price, validation blocks empty
  submissions, success state says “request, not a confirmation”, WhatsApp instructions,
  non-configured fallback.
- `booking.test.ts` — price/name snapshots are value copies (later edits don't rewrite);
  unpublished prices display as “Contact for details”.
- `review-form.test.tsx` — consent required, submissions land as pending.
- `review-moderation.test.ts` — approve/reject/hide transition rules.
- `whatsapp.test.ts` — exact message template, encoding, number normalisation.
- `phone.test.ts`, `validation.test.ts`, `rate-limit.test.ts`, `format.test.ts`.

---

## Deployment (e.g. Vercel)

1. Import the repo; framework preset **Next.js**.
2. Add the four environment variables from `.env.example` (production Supabase project).
3. Run the migrations against that project (see above).
4. Deploy. Then set **Settings → WhatsApp booking number** and review the Google review
   link from the dashboard.
5. Verify: register/confirm each admin email, sign in at `/admin/login` → dashboard
   opens; sign in with any other (customer) email → “Not authorised” screen.

### External configuration still required (cannot be done from this repo)

- A real Supabase project with **Email** auth enabled (phone auth disabled) and email
  verification on; production Site URL + redirect allow-list configured (see step 3).
- Google OAuth client credentials in Supabase → Authentication → Providers → Google for
  “Continue with Google” (the button degrades gracefully until configured).
- Each of the two admin emails must complete one registration + email confirmation
  (or Google sign-in with that account) before dashboard access.
- Optional: exact Google review URL, WhatsApp destination number, real photos/content.

---

## Repository layout

```
supabase/migrations/      # schema, RLS, storage + seeds (run in order)
src/app/(public)/         # home, services, portfolio, reviews, about, privacy, terms, auth, account
src/app/(admin)/admin/    # login + guarded dashboard (layout enforces allowlist)
src/app/api/              # public: /bookings /reviews /services · admin: /admin/*
src/components/           # UI (glass design system, booking modal, panels…)
src/lib/                  # supabase clients, requireAdmin, validation, whatsapp, settings…
tests/                    # Vitest suite
```
