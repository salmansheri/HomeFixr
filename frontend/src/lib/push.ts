import { isRunningInExpoGo } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, type Href } from 'expo-router';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';
import { getSessionState, setBeforeSignOut, subscribeSession } from '@/lib/auth/session-store';

/**
 * Push notifications through Expo's push service (FCM on Android). Needs a development or store
 * build with an EAS project id: Expo Go on Android has no remote push since SDK 53, and web isn't
 * supported. Without push, the WebSocket and polling still keep screens current while the app is open.
 */
const projectId: string | undefined =
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;

export const pushSupported =
  Platform.OS !== 'web' &&
  !isRunningInExpoGo() &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  !!projectId;

let registeredToken: string | null = null;
let started = false;

/** Deep links from notification taps; the backend sends a `url` such as /bookings/<id>. */
function openFromNotification(data: unknown) {
  const url = (data as { url?: unknown } | undefined)?.url;
  if (typeof url === 'string' && url.startsWith('/')) router.push(url as Href);
}

async function register() {
  const Notifications = await import('expo-notifications');
  if (Platform.OS === 'android') {
    // The backend sends to this channel; high importance makes job offers pop up.
    await Notifications.setNotificationChannelAsync('bookings', {
      name: 'Bookings and job offers',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return;

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  if (token === registeredToken) return;
  await api.PUT('/api/v1/me/push-token', { body: { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' } });
  registeredToken = token;
}

/** Call once at startup: registers after sign-in and routes notification taps. */
export async function startPush() {
  if (!pushSupported || started) return;
  started = true;
  const Notifications = await import('expo-notifications');

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  Notifications.addNotificationResponseReceivedListener((response) =>
    openFromNotification(response.notification.request.content.data),
  );
  // Opened from a notification while the app was closed.
  const last = Notifications.getLastNotificationResponse();
  if (last) openFromNotification(last.notification.request.content.data);

  // Stop pushes to this phone before the session ends (the call needs the access token).
  setBeforeSignOut(async () => {
    const token = registeredToken;
    registeredToken = null;
    if (token) await api.DELETE('/api/v1/me/push-token', { body: { token } }).catch(() => undefined);
  });

  const sync = () => {
    if (getSessionState().status === 'signedIn' && !registeredToken) {
      register().catch((e) => console.warn('[push] registration failed', e));
    }
  };
  subscribeSession(sync);
  sync();
}
