# Pakova Platform — Agent Instructions

Next.js 15 App Router web application (TypeScript, React 18, Tailwind CSS, Supabase, Cloudflare Turnstile) for Pakova's three business lines: **Car Wash**, **Barbería**, and **Telephone Shop** (`tienda`), plus an **Admin** dashboard.

## Commands

- `npm run dev` — start the Next.js development server.
- `npm run build` — create and validate a production build.
- `npm start` — serve the production build.
- `npm run lint` — run ESLint (`next/core-web-vitals`) across `src`.
- `npx eslint <path>` — run focused lint checks on a specific file.
- `npx tsc --noEmit` — run TypeScript type-checking (there is no configured test runner or `test` script in `package.json`).

## Architecture & Key Paths

- **Routes (`src/app/`)**:
  - Public experiences: `/`, `/barberia`, `/carwash`, `/tienda`, `/login`.
  - Admin panel: `/admin`.
  - API route handlers (`runtime = 'nodejs'`): `src/app/api/public-submissions/route.ts` and `src/app/api/admin/route.ts`.
- **Domain Types & Catalogs**:
  - `src/types/index.ts` — shared TypeScript interfaces (`BarberService`, `BarberStaff`, `VehicleType`, `CarwashService`, `CarwashExtra`, `BookedServiceDetail`, `Product`, `CartItem`, `BookingAppointment`, `CustomerProfile`).
  - `src/data/mockData.ts` — default catalog data and local fallbacks.
- **Data Access & Local Fallback**:
  - `src/lib/supabase.ts` — browser Supabase client setup (`isSupabaseConfigured`), record interfaces, DB-to-UI mapping, and `callAdminApi` helper for authenticated admin calls to `/api/admin`.
  - `src/lib/adminStore.ts` — `localStorage`-backed fallback store for local/demo mode; dispatches `pakova_storage_update` when writing.
- **Public Submissions & Pricing Security**:
  - `src/lib/publicSubmissions.ts` -> `POST /api/public-submissions` handles public bookings (`carwash`, `barberia`) and shop orders (`tienda`).
  - The server route validates payloads, checks origin and Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`, `TURNSTILE_ALLOWED_HOSTNAMES`), applies rate limiting, loads authoritative catalog prices from Supabase, computes totals server-side, and persists records using `SUPABASE_SERVICE_ROLE_KEY`. Client-computed prices are display-only and must never be trusted by the server.
- **Admin Operations**:
  - Admin mutations go through `POST /api/admin` with a Supabase `Bearer` access token; the route verifies the authenticated user and `app_metadata.role === 'admin'`. Keep operations aligned with Supabase RLS policies.
- **Database (`supabase/`)**:
  - `supabase/schema.sql` is the baseline schema; incremental schema changes belong in timestamp-prefixed files under `supabase/migrations/` (keep `schema.sql` aligned when appropriate).
  - Multi-service bookings retain primary `service_id` for compatibility alongside `service_ids` and `service_details`.
- **Shared Utilities**:
  - `src/utils/booking.ts` — centralizes `getBarberTimeSlots()` (validated on the server by `/api/public-submissions`).
  - `src/utils/whatsapp.ts` — `formatPrice` (Guaraníes `Gs. ...` with `es-PY` formatting) and `createWhatsAppUrl`.

## Conventions & Guardrails

- **Language & Styling**: Keep all user-facing UI copy and error messages in Spanish. Follow existing Tailwind theme tokens in `tailwind.config.ts` (`carwash`, `shop`, `barber`, `background`, `surface`, `muted`).
- **Secrets**: Never expose `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, or other server-only secrets in client components or `NEXT_PUBLIC_*` environment variables.
- **End-to-End Changes**: When updating booking or catalog behavior, update the full chain: UI selection/summary, request validation, server-side price calculation in `/api/public-submissions`, types/persistence (`src/types/index.ts`, `src/lib/supabase.ts`, `supabase/`), and `/admin` views/handlers.
- **Error Handling**: Surface explicit errors from network, validation, and database operations rather than silently falling back or reporting false success.
