import type { ConfigContext, ExpoConfig } from 'expo/config';

import appConfig from './src/config/brand.json';

const LOCALES = ['fr', 'ar', 'en', 'es'];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: appConfig.name,
  slug: appConfig.slug,
  scheme: appConfig.scheme,
  version: appConfig.version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#EEF1F8',
  ios: {
    bundleIdentifier: appConfig.iosBundleId,
    supportsTablet: false,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Votre position sert à trouver les professionnels les plus proches de vous.',
    },
  },
  android: {
    package: appConfig.androidPackage,
    adaptiveIcon: {
      backgroundColor: '#2340F0',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
    predictiveBackGestureEnabled: false,
  },
  // Mobile only: react-native-maps and the native bottom sheet have no web build.
  platforms: ['ios', 'android'],
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 120,
        backgroundColor: '#2340F0',
      },
    ],
    [
      'expo-localization',
      {
        supportedLocales: { ios: LOCALES, android: LOCALES },
        supportsRTL: true,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Votre position sert à trouver les professionnels les plus proches de vous.',
      },
    ],
    'expo-sqlite',
    [
      'expo-image-picker',
      {
        photosPermission: 'Ajoutez des photos du problème pour aider le pro à préparer son intervention.',
        cameraPermission:
          'L’appareil photo sert à photographier le problème pour le pro, ou votre CIN et un selfie pour vérifier votre compte pro.',
        // The app never records video or sound: don't ask for the microphone.
        microphonePermission: false,
      },
    ],
  ],
  experiments: { typedRoutes: true },
});
