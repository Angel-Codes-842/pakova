# Copilot instructions for Pakova

## Commands

- `npm run dev` starts the Next.js development server.
- `npm run build` creates and validates a production build.
- `npm start` serves the production build.
- `npm run lint` runs ESLint over `src`.
- For a focused lint check, run `npx eslint src/app/carwash/page.tsx` (replace the path with the changed file).
- There is no test script or configured test runner in `package.json`; use TypeScript validation with `npx tsc --noEmit` alongside lint/build checks.

## Architecture

- This is a Next.js 15 App Router application. Route pages in `src/app` cover the home page and the Barbería, Car Wash, Telephone Shop, admin, and login experiences. Interactive pages and booking components are client-rendered; API route handlers live under `src/app/api`.
- Shared domain types live in `src/types`; catalog defaults are in `src/data/mockData`. `src/lib/supabase.ts` owns browser Supabase setup, database-to-UI mapping, and typed data operations. `src/lib/adminStore.ts` provides localStorage-backed data for local/demo fallback and emits `pakova_storage_update` when it writes.
- Public bookings and shop orders go through `src/lib/publicSubmissions.ts` to `/api/public-submissions`. That server route validates input, checks origin and Turnstile, rate-limits submissions, reads current catalog prices from Supabase, calculates totals server-side, and persists records with the server-only service-role key. Treat client prices as display-only, never as trusted submission values.
- Admin database operations go through `/api/admin` using the Supabase session access token. The route verifies the user and `app_metadata.role === 'admin'`; database access must also remain consistent with the Supabase RLS policies.
- `supabase/schema.sql` describes the full database setup. Add schema changes as timestamp-prefixed SQL files in `supabase/migrations`; keep the baseline schema in sync when appropriate. Booking services retain a primary `service_id` for compatibility and use `service_ids` / `service_details` for multi-service bookings.

## Repository conventions

- Keep UI copy in Spanish and follow the existing Tailwind styling and component patterns. Display prices in guaraníes with `formatPrice` from `src/utils/whatsapp.ts`.
- Keep server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, Turnstile secret) out of client code and `NEXT_PUBLIC_*` variables. Browser Supabase access uses only the public anon key; authorization is enforced server-side and by RLS.
- When changing booking/catalog behavior, update its end-to-end path: UI selection and summary, request validation, server-side price calculation, persistence/types, and the admin display as applicable. Barber time options are centralized in `src/utils/booking.ts` and validated by the public submissions API.
- Prefer the existing API/store helpers over direct Supabase access from UI components for administrative writes. Preserve explicit errors from database and network operations rather than silently presenting success.
