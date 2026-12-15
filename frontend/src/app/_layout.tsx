import { loadLanguage } from '@/lib/i18n';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { queryClient } from '@/lib/query-client';
import { bootstrapSession } from '@/lib/auth/session-store';
import { useSession } from '@/lib/auth/use-session';
import { startNetworkWatch } from '@/lib/network';
import { startPush } from '@/lib/push';
import { startRealtime } from '@/lib/realtime';

SplashScreen.preventAutoHideAsync();
startNetworkWatch();
bootstrapSession();
loadLanguage();
startRealtime();
void startPush();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <RootNavigator />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

/**
 * Which screens exist depends on the session: signed out → welcome and sign-in; signed in without a
 * role → choose-role; signed in with a role → the app. Worker registration is open to any signed-in
 * user, because picking "worker" happens before the WORKER role exists.
 */
function RootNavigator() {
  const session = useSession();

  useEffect(() => {
    if (session.status !== 'loading') SplashScreen.hide();
  }, [session.status]);

  const offline = session.status === 'offline';
  const signedIn = session.status === 'signedIn';
  const needsRole = signedIn && session.user.roles.length === 0;

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="legal" options={{ title: 'Terms and privacy' }} />

      <Stack.Protected guard={offline}>
        <Stack.Screen name="offline" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!signedIn && !offline}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
        <Stack.Screen name="verify" options={{ title: 'Enter code' }} />
      </Stack.Protected>

      <Stack.Protected guard={needsRole}>
        <Stack.Screen name="choose-role" options={{ title: 'Welcome to HomeFixr' }} />
      </Stack.Protected>

      <Stack.Protected guard={signedIn && !needsRole}>
        <Stack.Screen name="home" options={{ title: 'HomeFixr' }} />
        <Stack.Screen name="profile" options={{ title: 'Your profile' }} />
        <Stack.Screen name="addresses/index" options={{ title: 'Saved addresses' }} />
        <Stack.Screen name="addresses/edit" options={{ title: 'Address' }} />
        <Stack.Screen name="category/[id]" options={{ title: 'Services' }} />
        <Stack.Screen name="service/[id]" options={{ title: 'Service' }} />
        <Stack.Screen name="worker/[id]" options={{ title: 'Worker' }} />
        <Stack.Screen name="book/[serviceId]" options={{ title: 'Book' }} />
        <Stack.Screen name="bookings/index" options={{ title: 'Your bookings' }} />
        <Stack.Screen name="bookings/[id]" options={{ title: 'Booking' }} />
        <Stack.Screen name="offers/[id]" options={{ title: 'Job request' }} />
        <Stack.Screen name="jobs/index" options={{ title: 'Your jobs' }} />
        <Stack.Screen name="jobs/[id]" options={{ title: 'Job' }} />
        <Stack.Screen name="earnings" options={{ title: 'Your earnings' }} />
        <Stack.Screen name="support/index" options={{ title: 'Help' }} />
        <Stack.Screen name="support/chat" options={{ title: 'Ask HomeFixr' }} />
        <Stack.Screen name="support/report" options={{ title: 'Report a problem' }} />
        <Stack.Screen name="chat/[bookingId]" options={{ title: 'Chat' }} />
      </Stack.Protected>

      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="worker/register" options={{ title: 'Worker registration' }} />
      </Stack.Protected>
    </Stack>
  );
}
