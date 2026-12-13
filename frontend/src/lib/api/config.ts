import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Port of the local Spring Boot backend (8080 is taken by Oracle on the dev machine). */
const DEV_API_PORT = 8090;

/**
 * In development, reach the backend on the same machine that serves Metro, so a physical phone
 * on the LAN, an emulator and the web build all work without config. Override with
 * EXPO_PUBLIC_API_URL in `.env.local`, and always set it for preview/production builds.
 */
// Expo's tunnel hosts carry Metro only; the backend is never reachable through them.
const TUNNEL_HOST = /\.(exp\.direct|expo\.app|ngrok(-free)?\.(io|app))$/;

function devApiUrl(): string {
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (metroHost && TUNNEL_HOST.test(metroHost)) {
    console.warn(
      `[api] Metro is running through a tunnel (${metroHost}), which can't reach the backend. ` +
        'Set EXPO_PUBLIC_API_URL in frontend/.env.local to http://<this PC\'s Wi-Fi IP>:8090 and restart Expo.',
    );
  }
  const host = metroHost ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
  return `http://${host}:${DEV_API_PORT}`;
}

function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (__DEV__) return devApiUrl();
  throw new Error('EXPO_PUBLIC_API_URL must be set for non-development builds');
}

export const API_URL = resolveApiUrl();
