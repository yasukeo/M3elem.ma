// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Edge Functions run on Deno (npm: imports, Deno globals), outside the app's toolchain.
    ignores: ['dist/*', 'supabase/functions/**'],
  },
]);
