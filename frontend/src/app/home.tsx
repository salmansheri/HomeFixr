import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { useAddresses } from '@/features/addresses/hooks';
import { labelName } from '@/features/addresses/labels';
import { useMyWorkerProfile, type WorkerProfile } from '@/features/workers/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/auth/use-session';

export default function HomeScreen() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  const { user } = session;
  const isCustomer = user.roles.includes('CUSTOMER');
  const isWorker = user.roles.includes('WORKER');
  const firstName = user.fullName?.split(' ')[0];

  return (
    <Screen>
      <View style={styles.intro}>
        <ThemedText type="subtitle">{firstName ? `Hi, ${firstName}` : 'Welcome'}</ThemedText>
        <ThemedText themeColor="textSecondary">Home repairs, sorted.</ThemedText>
      </View>

      {!user.fullName ? (
        <Card onPress={() => router.push('/profile')} accessibilityLabel="Add your name">
          <ThemedText type="smallBold">Add your name</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            So workers know who they’re meeting.
          </ThemedText>
        </Card>
      ) : null}

      {isWorker ? <WorkerStatus /> : null}
      {isCustomer ? <CustomerHome /> : null}

      {!isCustomer && !isWorker ? (
        <Card>
          <ThemedText type="smallBold">Admin account</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Worker approvals and bookings are managed in the HomeFixr admin panel.
          </ThemedText>
        </Card>
      ) : null}

      <View style={styles.links}>
        <Button title="Your profile" variant="secondary" onPress={() => router.push('/profile')} />
        {isCustomer && !isWorker ? (
          <Button title="Do repairs? Register as a worker" variant="ghost" onPress={() => router.push('/worker/register')} />
        ) : null}
      </View>
    </Screen>
  );
}

function CustomerHome() {
  const addresses = useAddresses();
  const primary = addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0];

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        YOUR ADDRESS
      </ThemedText>
      {addresses.isPending ? (
        <LoadingState label="Loading your addresses…" />
      ) : addresses.isError ? (
        <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
      ) : primary ? (
        <Card onPress={() => router.push('/addresses')} accessibilityLabel="Manage saved addresses">
          <ThemedText type="smallBold">{labelName(primary.label)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[primary.line1, primary.line2, primary.city, primary.pincode].filter(Boolean).join(', ')}
          </ThemedText>
          <ThemedText type="small" themeColor="primary">
            {addresses.data!.length > 1 ? `Manage ${addresses.data!.length} addresses` : 'Manage addresses'}
          </ThemedText>
        </Card>
      ) : (
        <Card onPress={() => router.push('/addresses/edit')} accessibilityLabel="Add your home address">
          <ThemedText type="smallBold">Add your home address</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            We use it to find workers near you.
          </ThemedText>
        </Card>
      )}
      <Card>
        <ThemedText type="smallBold">Booking opens soon</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          We’re onboarding verified plumbers, electricians and carpenters in your area.
        </ThemedText>
      </Card>
    </View>
  );
}

const STATUS_COPY: Record<WorkerProfile['verificationStatus'], { title: string; body: string }> = {
  PENDING: {
    title: "We're checking your details",
    body: 'Our team reviews your ID and skills, usually within a day. You can still edit your registration.',
  },
  APPROVED: {
    title: "You're verified",
    body: 'Customers will be able to find you when booking opens. Keep your profile up to date.',
  },
  REJECTED: {
    title: 'Your registration needs changes',
    body: 'Fix the issue below and submit again.',
  },
};

function WorkerStatus() {
  const theme = useTheme();
  const profile = useMyWorkerProfile();

  if (profile.isPending) return <LoadingState label="Loading your worker profile…" />;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  if (!profile.data) return null;

  const { verificationStatus: status, rejectionReason, skills } = profile.data;
  const copy = STATUS_COPY[status];
  const accent = status === 'APPROVED' ? theme.success : status === 'REJECTED' ? theme.danger : theme.primary;

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        WORKER
      </ThemedText>
      <Card style={[styles.statusCard, { borderLeftColor: accent }]}>
        <ThemedText type="smallBold" style={{ color: accent }}>
          {copy.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {copy.body}
        </ThemedText>
        {status === 'REJECTED' && rejectionReason ? (
          <ThemedText type="small">Reason: {rejectionReason}</ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          Skills: {skills.map((s) => s.name).join(', ')}
        </ThemedText>
        <Button
          title={status === 'REJECTED' ? 'Fix and resubmit' : 'Edit registration'}
          variant={status === 'REJECTED' ? 'primary' : 'ghost'}
          onPress={() => router.push('/worker/register')}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: Spacing.one },
  section: { gap: Spacing.two },
  links: { gap: Spacing.two },
  statusCard: { borderLeftWidth: 4 },
});
