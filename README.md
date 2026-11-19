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

## Scripts

`npm run typecheck` · `npm run doctor`
