# myhotel — hotel website + operations demo

Guest site (rooms, booking, restaurant, spa, events) and staff admin
(front desk, housekeeping, staff, CMS, marketing) for Ghana hotels.
React + Vite + Tailwind + Supabase.

**Demo mode** (`VITE_DEMO_MODE=true`, see `.env.example`): welcome modal
personalizes the site with the prospect's hotel name/town, one-tap demo
logins on `/auth`, sample data, bookings saved on-device only. No payment
is taken — online payment is not connected; guests reserve and pay at hotel.

**Live mode** (`VITE_DEMO_MODE=false` + real Supabase keys): demo logins and
sample data disappear. Apply `supabase/migrations/*`, deploy edge functions,
claim ownership at `/admin/claim` before handover.

Audit: see `AUDIT-2026-12-12.md`.
