import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useReport, type TicketCategory } from '@/features/support/hooks';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

/** "Report a problem", optionally about one booking (?bookingId=), and the SOS screen (?sos=1). */
export default function ReportScreen() {
  const { bookingId, sos } = useLocalSearchParams<{ bookingId?: string; sos?: string }>();
  const isSos = sos === '1';
  const theme = useTheme();
  const report = useReport();
  const [category, setCategory] = useState<TicketCategory>('COMPLAINT');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string>();

  if (report.isSuccess) {
    const t = report.data;
    return (
      <Screen footer={<Button title="Done" size="lg" onPress={() => router.back()} />}>
        <View style={styles.done} accessibilityLiveRegion="polite">
          <MaterialCommunityIcons name="check-circle" size={48} color={theme.success} />
          <ThemedText type="subtitle">{isSos ? 'HomeFixr has been alerted' : 'Sent to the HomeFixr team'}</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            Request #{t.number}. {isSos ? 'The team will contact you right away.' : 'You can follow it on the Help page.'}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  const submit = () => {
    const text = description.trim();
    if (!isSos && text.length < 10) {
      setError('Tell us what happened (at least 10 characters).');
      return;
    }
    setError(undefined);
    report.mutate({ category: isSos ? 'SAFETY' : category, bookingId, description: text || undefined, sos: isSos });
  };

  return (
    <Screen
      footer={
        <Button
          title={isSos ? 'Alert HomeFixr' : 'Send'}
          variant={isSos ? 'danger' : 'primary'}
          size="lg"
          loading={report.isPending}
          onPress={submit}
        />
      }>
      {isSos ? (
        <View style={styles.section}>
          <Pressable
            onPress={() => Linking.openURL('tel:112')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.call, { backgroundColor: pressed ? theme.primaryPressed : theme.danger }]}>
            <MaterialCommunityIcons name="phone-alert" size={24} color={theme.onPrimary} />
            <ThemedText type="subtitle" style={{ color: theme.onPrimary }}>
              Call 112
            </ThemedText>
          </Pressable>
          <ThemedText themeColor="textSecondary">
            If you are in danger, call 112 first. Then alert HomeFixr so the team can act on this booking.
          </ThemedText>
        </View>
      ) : (
        <View style={styles.section}>
          <ThemedText themeColor="textSecondary">
            {bookingId ? 'About this booking. ' : ''}The HomeFixr team reads every report and replies on the Help page.
          </ThemedText>
          <ChipGroup<TicketCategory>
            label="What is it about?"
            options={[
              { value: 'COMPLAINT', label: 'A complaint' },
              { value: 'DISPUTE', label: 'Payment or price' },
              { value: 'SAFETY', label: 'Safety' },
              { value: 'OTHER', label: 'Something else' },
            ]}
            selected={[category]}
            onToggle={setCategory}
          />
        </View>
      )}
      <Input
        label={isSos ? 'What is happening? (optional)' : 'What happened?'}
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={1000}
        error={error}
        style={styles.input}
      />
      {report.isError ? (
        <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
          {toUserMessage(report.error)}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three },
  call: {
    minHeight: MinTouchTarget + 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.md,
  },
  input: { marginTop: Spacing.three },
  done: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.five },
  center: { textAlign: 'center' },
});
