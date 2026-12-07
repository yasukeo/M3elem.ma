# Hrayfi

Expo (SDK 58) + React Native + TypeScript app connecting people in Morocco with local pros and shops.

## Run on your phone (Expo Go)

1. Install the latest **Expo Go** from the App Store / Play Store.
2. `npm install`
3. `npx expo start` (or `npx expo start --tunnel` if your phone and PC are on different networks)
4. iPhone: scan the QR code with the Camera app. Android: scan it from Expo Go.

## Where things live

| Path | What |
| --- | --- |
| `src/config/brand.json` | App name, bundle ID, logo geometry (the one file to rename the app) |
| `src/theme/` | Colors, spacing, radii, shadows, type scale |
| `src/i18n/` | fr / ar / en / es strings, RTL handling (`direction.ts`) |
| `src/app/` | Screens (Expo Router) |
| `src/components/` | Reusable UI |
| `src/data/` | Types, repository (mock now, Supabase in phase 2), TanStack Query hooks |

## Right-to-left layout

Native builds use `I18nManager.forceRTL` and restart the app. Expo Go resets native RTL, so there the root view's
`direction: 'rtl'` mirrors the layout live. See `src/i18n/direction.ts`.

## Backend (Supabase)

Without keys the app runs on local mock data (demo sign-in code `123456`). To use Supabase:

1. Apply `supabase/migrations/*` in order, then `supabase/seed.sql` (regenerate it with `npm run db:seed`).
2. Auth → Providers → Phone: enable it. Until an SMS provider is chosen, add test numbers + codes under "Test OTPs".
3. Copy `.env.example` to `.env.local` and fill in `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then restart `npx expo start`.
4. Book "as soon as possible" in the app, then run `npm run simulate-pro` (needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`)
   to drive the pro to you over Realtime. Add `-- --complete` to finish the job.

`npm run db:test` applies the migrations and seed to an in-memory Postgres + PostGIS (PGlite) and checks RLS and the RPCs.

## Scripts

`npm run typecheck` · `npm run lint` · `npm run doctor` · `npm run db:test` · `npm run db:seed` · `npm run simulate-pro`
