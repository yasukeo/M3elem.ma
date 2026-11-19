/**
 * Brand & app identity.
 * ➜ To rename the app, change the bundle id or restyle the logo, edit `brand.json` (this folder) — nothing else.
 *   It is read by app.config.ts (native name / bundle id) and by the UI (Logo, share copy).
 *   logo.innerRatio: inner radius of the 8-point star vs outer (lower = spikier); logo.holeRatio: centre hole (0 = none).
 */
import brand from './brand.json';

export const appConfig = brand;
export type AppConfig = typeof brand;
