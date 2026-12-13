import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const POINTS = [
  { title: 'Verified workers', body: 'Every plumber, electrician and carpenter is ID-checked before you see them.' },
  { title: 'Help nearby, fast', body: 'Your request goes to the closest available workers.' },
  { title: 'Clear prices', body: 'See the base price before you book. Pay by cash or UPI.' },
];

export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.background, paddingTop: insets.top + Spacing.six, paddingBottom: insets.bottom + Spacing.three },
      ]}>
      <View style={styles.body}>
        <View style={styles.brand}>
          <ThemedText type="smallBold" themeColor="primary">
            HomeFixr
          </ThemedText>
          <ThemedText type="subtitle">Home repairs, sorted.</ThemedText>
        </View>
        <View style={styles.points}>
          {POINTS.map((p) => (
            <View key={p.title} style={styles.point}>
              <View style={[styles.dot, { backgroundColor: theme.primary }]} />
              <View style={styles.pointText}>
                <ThemedText type="smallBold">{p.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {p.body}
                </ThemedText>
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.actions}>
        <Button title="Get started" size="lg" onPress={() => router.push('/sign-in')} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          Sign in with your mobile number. No password needed.
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  body: { gap: Spacing.five },
  brand: { gap: Spacing.two },
  points: { gap: Spacing.four },
  point: { flexDirection: 'row', gap: Spacing.three },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  pointText: { flex: 1, gap: Spacing.half },
  actions: { gap: Spacing.three },
  center: { textAlign: 'center' },
});
