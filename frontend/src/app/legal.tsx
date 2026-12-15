import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { CONSENT_VERSION } from '@/features/auth/api';

// Draft, written from how the app works. Have it reviewed by a lawyer before launch; when the
// wording changes, bump CONSENT_VERSION here and PrivacyService.CURRENT_CONSENT_VERSION.
const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'What HomeFixr is',
    body: 'HomeFixr connects you with independent, verified plumbers, electricians and carpenters near you. The workers are not HomeFixr employees; HomeFixr arranges the booking, the payment and support.',
  },
  {
    title: 'What we collect',
    body: 'Your mobile number, and if you give them, your name, email and addresses. Your bookings, payments, ratings, chat messages and support requests. For workers, also the ID document, skills, service area and location you share while available.',
  },
  {
    title: 'Why we use it',
    body: 'To sign you in, to find a worker near your address, to let you and the worker reach each other in the app, to take payments and issue refunds, and to handle complaints and safety reports. Workers see only your area until they accept a job, then your address. Your phone number is not shown to them.',
  },
  {
    title: 'The assistant',
    body: 'The support assistant reads your questions and, to answer them, your own bookings and payments. It runs on HomeFixr’s own servers. Conversations are kept so the support team can take over when you ask for a person.',
  },
  {
    title: 'Payments',
    body: 'Online payments go through Razorpay. HomeFixr never sees or stores your card or UPI details.',
  },
  {
    title: 'Deleting your account',
    body: 'You can delete your account from your profile once you have no open bookings or jobs. Your name, number, email and saved addresses are removed. Past bookings and payments are kept for accounting and disputes, without your details.',
  },
  {
    title: 'Contact',
    body: 'Questions about your data: use Help, then Report a problem, in the app.',
  },
];

export default function LegalScreen() {
  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        Terms and privacy notice, version {CONSENT_VERSION}
      </ThemedText>
      {SECTIONS.map((s) => (
        <View key={s.title} style={styles.section}>
          <ThemedText type="subtitle" accessibilityRole="header">
            {s.title}
          </ThemedText>
          <ThemedText>{s.body}</ThemedText>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two, marginTop: Spacing.three },
});
