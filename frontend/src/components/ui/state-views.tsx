import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';
import { useT } from '@/lib/i18n';

/**
 * The standard non-content states of a data screen: loading, error and empty.
 * Pair them with React Query: `isPending` → LoadingState, `isError` → ErrorState,
 * empty data → EmptyState. Keep showing stale data during refetches instead of a spinner.
 */
export function LoadingState({ label = 'Loading…', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <View style={styles.skeleton} accessibilityRole="progressbar" accessibilityLabel={label}>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  );
}

/** A grey placeholder in the shape of a card row. Pulses unless the user turned on Reduce motion. */
function SkeletonRow() {
  const theme = useTheme();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [opacity]);
  const block = { backgroundColor: theme.backgroundElement, borderRadius: Radius.sm };
  return (
    <Animated.View style={[styles.row, { opacity }]} importantForAccessibility="no-hide-descendants">
      <View style={[block, styles.lineLong]} />
      <View style={[block, styles.lineShort]} />
    </Animated.View>
  );
}

/** Small inline spinner for places too small for a skeleton (e.g. inside a button row). */
export function InlineSpinner() {
  const theme = useTheme();
  return <ActivityIndicator color={theme.primary} />;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const t = useT();
  return (
    <View style={styles.center}>
      <ThemedText type="smallBold">{t('somethingWrong')}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
        {toUserMessage(error)}
      </ThemedText>
      {onRetry ? <Button title={t('tryAgain')} variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <View style={styles.center}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {message ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  text: {
    textAlign: 'center',
  },
  skeleton: { gap: Spacing.three, paddingVertical: Spacing.three },
  row: { gap: Spacing.two },
  lineLong: { height: 18, width: '70%' },
  lineShort: { height: 14, width: '45%' },
});
