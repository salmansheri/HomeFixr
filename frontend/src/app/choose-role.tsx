import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { useBecomeCustomer } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

export default function ChooseRoleScreen() {
  const theme = useTheme();
  const becomeCustomer = useBecomeCustomer();

  return (
    <Screen>
      <View style={styles.intro}>
        <ThemedText type="subtitle">How will you use HomeFixr?</ThemedText>
        <ThemedText themeColor="textSecondary">You can register as a worker later too.</ThemedText>
      </View>

      <Card
        onPress={() => !becomeCustomer.isPending && becomeCustomer.mutate()}
        accessibilityLabel="I need a repair at home">
        <ThemedText type="default" style={styles.cardTitle}>
          I need a repair at home
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Book a verified plumber, electrician or carpenter near you.
        </ThemedText>
        {becomeCustomer.isPending ? (
          <ThemedText type="small" themeColor="primary">
            Setting up…
          </ThemedText>
        ) : null}
      </Card>

      <Card onPress={() => router.push('/worker/register')} accessibilityLabel="I do repairs, register as a worker">
        <ThemedText type="default" style={styles.cardTitle}>
          I do repairs
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Plumbers, electricians and carpenters: register, get verified and receive jobs nearby.
        </ThemedText>
      </Card>

      {becomeCustomer.isError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(becomeCustomer.error)}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: Spacing.two },
  cardTitle: { fontWeight: 700 },
});
