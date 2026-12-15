import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { DetailLine, StatusPill } from '@/components/booking-parts';
import { CashReceivedControl, WorkerPayment } from '@/components/payment-parts';
import { SupportLinks } from '@/components/support-links';
import { usePayment } from '@/features/payments/hooks';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { jobStatusLabel, whenLabel } from '@/features/bookings/display';
import { useAdvanceJob, useBooking, useCancelBooking, type Booking } from '@/features/bookings/hooks';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = useBooking(id);

  if (booking.isPending) return <Screen><LoadingState label="Loading job…" /></Screen>;
  if (booking.isError) return <Screen><ErrorState error={booking.error} onRetry={() => booking.refetch()} /></Screen>;
  if (booking.data.viewerRole === 'CUSTOMER') return <Redirect href={`/bookings/${id}`} />;
  return <Job job={booking.data} />;
}

function openMaps(job: Booking) {
  const { latitude: lat, longitude: lng } = job;
  const label = encodeURIComponent(job.customerName ?? 'Customer');
  const url =
    Platform.OS === 'android'
      ? `geo:${lat},${lng}?q=${lat},${lng}(${label})`
      : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  void Linking.openURL(url);
}

function Job({ job }: { job: Booking }) {
  const active = job.status === 'ACCEPTED' || job.status === 'ON_THE_WAY' || job.status === 'IN_PROGRESS';
  const payment = usePayment(job.id, job.status === 'COMPLETED');
  return (
    <Screen
      footer={
        active ? <JobActions job={job} /> : payment.data?.status === 'DUE' ? <CashReceivedControl job={job} /> : null
      }>
      <View style={styles.header}>
        <StatusPill status={job.status} label={jobStatusLabel(job.status)} />
        <ThemedText type="subtitle" style={styles.title}>
          {job.serviceName}
        </ThemedText>
        <ThemedText themeColor="textSecondary">{whenLabel(job.scheduledFor)}</ThemedText>
        {job.status === 'CANCELLED' ? (
          <ThemedText themeColor="textSecondary">
            {job.cancelledBy === 'WORKER'
              ? 'You cancelled this job.'
              : job.cancelledBy === 'CUSTOMER'
                ? 'The customer cancelled this job.'
                : 'HomeFixr cancelled this job.'}
            {job.cancelReason ? ` “${job.cancelReason}”` : ''}
          </ThemedText>
        ) : null}
      </View>

      <WorkerPayment job={job} />
      <SupportLinks bookingId={job.id} status={job.status} />

      <View style={styles.details}>
        <DetailLine icon="account-outline" label="Customer">
          {job.customerName ?? 'HomeFixr customer'}
        </DetailLine>
        <DetailLine icon="map-marker-outline" label={`Address · ${job.addressLabel.toLowerCase()}`}>
          <View style={styles.address}>
            <ThemedText>{job.addressLine}</ThemedText>
            {active ? <Button title="Open in Maps" variant="ghost" onPress={() => openMaps(job)} /> : null}
          </View>
        </DetailLine>
        {job.note ? (
          <DetailLine icon="message-text-outline" label="Customer’s note">
            {job.note}
          </DetailLine>
        ) : null}
        <DetailLine icon="currency-inr" label="Base price">
          {`${formatPrice(job.basePrice)} ${priceUnitLabel(job.priceUnit)}`}
        </DetailLine>
      </View>
    </Screen>
  );
}

const NEXT: Partial<Record<Booking['status'], { status: 'ON_THE_WAY' | 'IN_PROGRESS' | 'COMPLETED'; title: string }>> = {
  ACCEPTED: { status: 'ON_THE_WAY', title: 'I’m on my way' },
  ON_THE_WAY: { status: 'IN_PROGRESS', title: 'I’ve arrived, start work' },
  IN_PROGRESS: { status: 'COMPLETED', title: 'Mark job complete' },
};

function JobActions({ job }: { job: Booking }) {
  const theme = useTheme();
  const advance = useAdvanceJob(job.id);
  const [confirmDone, setConfirmDone] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const next = NEXT[job.status]!;

  if (cancelling) return <WorkerCancel job={job} onBack={() => setCancelling(false)} />;

  const error = advance.isError ? (
    <ThemedText type="small" style={{ color: theme.danger }}>
      {toUserMessage(advance.error)}
    </ThemedText>
  ) : null;

  if (next.status === 'COMPLETED' && confirmDone) {
    return (
      <>
        <ThemedText type="smallBold">Is the work finished?</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          The customer is told the job is done. This can’t be undone.
        </ThemedText>
        {error}
        <View style={styles.row}>
          <Button title="Not yet" variant="secondary" onPress={() => setConfirmDone(false)} style={styles.flex} />
          <Button
            title="Yes, it’s done"
            loading={advance.isPending}
            onPress={() => advance.mutate('COMPLETED')}
            style={styles.flex}
          />
        </View>
      </>
    );
  }

  return (
    <>
      {error}
      <Button
        title={next.title}
        size="lg"
        loading={advance.isPending}
        onPress={() => (next.status === 'COMPLETED' ? setConfirmDone(true) : advance.mutate(next.status))}
      />
      {job.status === 'ACCEPTED' ? (
        <Button title="Already there? Start work" variant="ghost" onPress={() => advance.mutate('IN_PROGRESS')} />
      ) : null}
      {job.canCancel ? <Button title="Can’t make it" variant="ghost" onPress={() => setCancelling(true)} /> : null}
    </>
  );
}

function WorkerCancel({ job, onBack }: { job: Booking; onBack: () => void }) {
  const theme = useTheme();
  const cancel = useCancelBooking(job.id);
  const [reason, setReason] = useState('');
  return (
    <>
      <ThemedText type="smallBold">Cancel this job?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {job.customerName ?? 'The customer'} sees your reason and can book again.
      </ThemedText>
      <Input
        label="Reason"
        placeholder="E.g. bike broke down on the way"
        value={reason}
        onChangeText={setReason}
        maxLength={300}
      />
      {cancel.isError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(cancel.error)}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        <Button title="Keep the job" variant="secondary" onPress={onBack} style={styles.flex} />
        <Button
          title="Cancel job"
          variant="danger"
          loading={cancel.isPending}
          disabled={!reason.trim()}
          onPress={() => cancel.mutate(reason.trim())}
          style={styles.flex}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: Spacing.two },
  title: { fontSize: 28, lineHeight: 34 },
  details: { gap: Spacing.three },
  address: { gap: Spacing.two, alignItems: 'flex-start' },
  row: { flexDirection: 'row', gap: Spacing.two },
});
