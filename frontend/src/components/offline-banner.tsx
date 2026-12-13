import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useIsOnline } from '@/lib/network';

/** Shown at the top of every screen while the phone has no internet. Data on screen may be stale. */
export function OfflineBanner() {
  const theme = useTheme();
  const online = useIsOnline();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: theme.backgroundSelected }]}>
      <MaterialCommunityIcons name="wifi-off" size={20} color={theme.text} />
      <ThemedText type="small" style={styles.text}>
        You’re offline. This screen updates when you’re back online.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  text: { flex: 1 },
});
