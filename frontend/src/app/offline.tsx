import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';
import { bootstrapSession } from '@/lib/auth/session-store';
import { useSession } from '@/lib/auth/use-session';

/** Shown when a saved session exists but HomeFixr can't be reached to restore it. */
export default function OfflineScreen() {
  const theme = useTheme();
  const session = useSession();
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ThemedText type="subtitle">You’re offline</ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.center}>
        {session.status === 'offline' ? toUserMessage(session.error) : 'Check your connection.'}
      </ThemedText>
      <Button title="Try again" size="lg" onPress={() => bootstrapSession()} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch' },
});
