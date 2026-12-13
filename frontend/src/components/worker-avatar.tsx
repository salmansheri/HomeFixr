import { StyleSheet, View } from 'react-native';

import { AuthImage } from '@/components/auth-image';
import { ThemedText } from '@/components/themed-text';
import { initials } from '@/features/workers/directory';
import { useTheme } from '@/hooks/use-theme';

/** The worker's profile photo, or their initials on a tinted circle. */
export function WorkerAvatar({ name, photoId, size = 56 }: { name: string | null; photoId: string | null; size?: number }) {
  const theme = useTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View
      style={[styles.base, shape, { backgroundColor: theme.backgroundSelected }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <ThemedText style={{ fontSize: size * 0.36, lineHeight: size * 0.44, fontWeight: 700 }} themeColor="textSecondary">
        {initials(name)}
      </ThemedText>
      {photoId ? <AuthImage fileId={photoId} style={[StyleSheet.absoluteFill, shape]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
