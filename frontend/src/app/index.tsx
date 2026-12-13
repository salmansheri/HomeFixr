import { Redirect } from 'expo-router';

import { useSession } from '@/lib/auth/use-session';

/**
 * Entry route: always available, sends each session state to its starting screen. The guards in
 * _layout.tsx then keep users out of screens that don't match their session.
 */
export default function Index() {
  const session = useSession();
  switch (session.status) {
    case 'loading':
      return null; // splash screen is still showing
    case 'offline':
      return <Redirect href="/offline" />;
    case 'signedOut':
      return <Redirect href="/welcome" />;
    case 'signedIn':
      return <Redirect href={session.user.roles.length === 0 ? '/choose-role' : '/home'} />;
  }
}
