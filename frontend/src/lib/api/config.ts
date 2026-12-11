import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Port of the local Spring Boot backend (8080 is taken by Oracle on the dev machine). */
const DEV_API_PORT = 8090;

/**
 * In development, reach the backend on the same machine that serves Metro, so a physical phone
 * on the LAN, an emulator and the web build all work without config. Override with
 * EXPO_PUBLIC_API_URL in `.env.local`, and always set it for preview/production builds.
 */
function devApiUrl(): string {
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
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
