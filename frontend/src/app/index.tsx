import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { Button } from '@/components/ui/button';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useSystemHealth } from '@/features/system/use-system-health';
import { API_URL } from '@/lib/api/config';
import { useTheme } from '@/hooks/use-theme';

export default function HomeScreen() {
  const theme = useTheme();
  const health = useSystemHealth();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <ThemedText type="subtitle">Home repairs, sorted.</ThemedText>
        <ThemedText themeColor="textSecondary">
          Plumbers, electricians and carpenters near you. Booking opens soon.
        </ThemedText>
      </View>

      <Card>
        <ThemedText type="smallBold">Server status</ThemedText>
        {health.isPending ? (
          <LoadingState label="Checking the server…" />
        ) : health.isError ? (
          <ErrorState error={health.error} onRetry={() => health.refetch()} />
        ) : (
          <View style={styles.status}>
            <ThemedText style={{ color: health.data.status === 'UP' ? theme.success : theme.danger }}>
              {health.data.status}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              API {health.data.version} · {API_URL}
            </ThemedText>
            <Button
              title="Check again"
              variant="ghost"
              loading={health.isFetching}
              onPress={() => health.refetch()}
            />
          </View>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  intro: {
    gap: Spacing.two,
  },
  status: {
    gap: Spacing.two,
  },
});
