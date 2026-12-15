import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { MinTouchTarget, Spacing } from '@/constants/theme';
import { useFaqs, useMyTickets, type Faq, type Ticket } from '@/features/support/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/auth/session-store';
import { useT } from '@/lib/i18n';

const CATEGORY: Record<Ticket['category'], string> = {
  COMPLAINT: 'Complaint',
  DISPUTE: 'Payment dispute',
  SAFETY: 'Safety',
  OTHER: 'Question for the team',
};

const STATUS: Record<Ticket['status'], string> = {
  OPEN: 'Waiting for the team',
  ASSIGNED: 'The team is on it',
  RESOLVED: 'Resolved',
};

export default function SupportScreen() {
  const theme = useTheme();
  const signedIn = useSession().status === 'signedIn';
  const faqs = useFaqs();
  const t = useT();
  return (
    <Screen>
      <View style={styles.actions}>
        {signedIn ? (
          <>
            <Button title={t('askAssistant')} size="lg" onPress={() => router.push('/support/chat')} />
            <Button title={t('reportProblem')} variant="secondary" onPress={() => router.push('/support/report')} />
          </>
        ) : null}
        <Pressable
          onPress={() => Linking.openURL('tel:112')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.emergency, { backgroundColor: pressed ? theme.backgroundSelected : theme.dangerBackground }]}>
          <MaterialCommunityIcons name="phone-alert" size={22} color={theme.danger} />
          <ThemedText type="smallBold" themeColor="danger">
            {t('inDanger')}
          </ThemedText>
        </Pressable>
      </View>

      {signedIn ? <MyTickets /> : null}
      <Button title={t('termsAndPrivacy')} variant="ghost" onPress={() => router.push('/legal')} />

      <View style={styles.section}>
        <ThemedText type="subtitle">{t('commonQuestions')}</ThemedText>
        {faqs.isPending ? (
          <LoadingState />
        ) : faqs.isError ? (
          <ErrorState error={faqs.error} onRetry={() => faqs.refetch()} />
        ) : (
          <View accessibilityRole="list">
            {faqs.data.map((f) => (
              <FaqRow key={f.id} faq={f} />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

function MyTickets() {
  const tickets = useMyTickets();
  if (!tickets.data || tickets.data.length === 0) return null;
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Your requests</ThemedText>
      {tickets.data.map((t) => (
        <Card key={t.id} style={styles.ticket}>
          <View style={styles.ticketHead}>
            <ThemedText type="smallBold">
              {CATEGORY[t.category]} · #{t.number}
            </ThemedText>
            <ThemedText type="small" themeColor={t.status === 'RESOLVED' ? 'success' : 'textSecondary'}>
              {t.source === 'SOS' && t.status !== 'RESOLVED' ? 'SOS sent · ' : ''}
              {STATUS[t.status]}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
            {t.description}
          </ThemedText>
          {t.resolution ? (
            <ThemedText type="small">
              <ThemedText type="smallBold">HomeFixr: </ThemedText>
              {t.resolution}
            </ThemedText>
          ) : null}
        </Card>
      ))}
    </View>
  );
}

function FaqRow({ faq }: { faq: Faq }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.faq, { borderBottomColor: theme.border }]}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.faqHead}>
        <ThemedText style={styles.flex}>{faq.question}</ThemedText>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={theme.textSecondary} />
      </Pressable>
      {open ? (
        <ThemedText themeColor="textSecondary" style={styles.answer}>
          {faq.answer}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { gap: Spacing.two },
  emergency: {
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: 12,
  },
  section: { gap: Spacing.two, marginTop: Spacing.three },
  ticket: { gap: Spacing.one },
  ticketHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  faq: { borderBottomWidth: StyleSheet.hairlineWidth },
  faqHead: { minHeight: MinTouchTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  answer: { paddingBottom: Spacing.three },
});
