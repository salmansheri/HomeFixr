import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { BookingSteps, DetailLine } from '@/components/booking-parts';
import { CustomerPayment, ReviewBlock } from '@/components/payment-parts';
import { SupportLinks } from '@/components/support-links';
import { usePayment } from '@/features/payments/hooks';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { WorkerAvatar } from '@/components/worker-avatar';
import { Radius, Spacing } from '@/constants/theme';
import { statusLabel, statusTone, whenLabel } from '@/features/bookings/display';
import { useBooking, useCancelBooking, type Booking } from '@/features/bookings/hooks';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import { experienceLabel, ratingLabel } from '@/features/workers/directory';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const booking = useBooking(id);

  if (booking.isPending) return <Screen><LoadingState label="Loading booking…" /></Screen>;
  if (booking.isError) return <Screen><ErrorState error={booking.error} onRetry={() => booking.refetch()} /></Screen>;
  // Workers opening a booking link land on their job screen.
  if (booking.data.viewerRole === 'WORKER') return <Redirect href={`/jobs/${id}`} />;
  return <CustomerBooking booking={booking.data} />;
}

function CustomerBooking({ booking }: { booking: Booking }) {
  const payment = usePayment(booking.id, booking.status === 'COMPLETED');
  // While the job is unpaid, paying is the one primary action on the screen.
  const finished =
    booking.status === 'CANCELLED' || (booking.status === 'COMPLETED' && payment.data != null && payment.data.status !== 'DUE');
  return (
    <Screen
      footer={
        booking.canCancel ? (
          <CancelControl booking={booking} />
        ) : finished ? (
          <Button title="Book this service again" onPress={() => router.push(`/book/${booking.serviceId}`)} />
        ) : null
      }>
      <StatusHeader booking={booking} />
      <CustomerPayment booking={booking} />
      <ReviewBlock booking={booking} />
      <SupportLinks bookingId={booking.id} status={booking.status} />
      {booking.worker ? <WorkerBlock booking={booking} /> : null}
      {booking.status !== 'CANCELLED' ? <BookingSteps booking={booking} /> : null}
      <View style={styles.details}>
        <DetailLine icon="wrench-outline" label="Service">
          {`${booking.serviceName} · ${formatPrice(booking.basePrice)} ${priceUnitLabel(booking.priceUnit)}`}
        </DetailLine>
        <DetailLine icon="clock-outline" label="When">
          {whenLabel(booking.scheduledFor)}
        </DetailLine>
        <DetailLine icon="map-marker-outline" label="Address">
          {booking.addressLine}
        </DetailLine>
        {booking.note ? (
          <DetailLine icon="message-text-outline" label="Your note">
            {booking.note}
          </DetailLine>
        ) : null}
      </View>
    </Screen>
  );
}

function headline(b: Booking): string {
  const name = b.worker?.fullName ?? 'Your worker';
  switch (b.status) {
    case 'REQUESTED':
      return b.scheduledFor
        ? `Your request for ${whenLabel(b.scheduledFor).toLowerCase()} is with verified workers nearby. We’ll tell you when one accepts.`
        : 'Your request is with verified workers nearby. We’ll tell you as soon as one accepts.';
    case 'ACCEPTED':
      return b.scheduledFor
        ? `${name} will come ${whenLabel(b.scheduledFor).toLowerCase()}.`
        : `${name} accepted and will set off soon.`;
    case 'ON_THE_WAY':
      return `${name} is on the way to you.`;
    case 'IN_PROGRESS':
      return `${name} is working on it.`;
    case 'COMPLETED':
      return 'The job is done. Thanks for using HomeFixr.';
    case 'CANCELLED':
      switch (b.cancelledBy) {
        case 'SYSTEM':
          return 'No worker could take this booking in time. Try booking a time slot.';
        case 'WORKER':
          return `${name} had to cancel${b.cancelReason ? `: “${b.cancelReason}”` : '.'}`;
        case 'ADMIN':
          return `HomeFixr cancelled this booking${b.cancelReason ? `: “${b.cancelReason}”` : '.'}`;
        default:
          return 'You cancelled this booking.';
      }
  }
}

function StatusHeader({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const tone = theme[statusTone(booking.status)];
  return (
    <View style={styles.header} accessibilityLiveRegion="polite">
      <View style={styles.statusRow}>
        {booking.status === 'REQUESTED' ? <ActivityIndicator color={theme.primary} /> : null}
        <ThemedText style={[styles.status, { color: booking.status === 'CANCELLED' ? theme.text : tone }]}>
          {statusLabel(booking.status)}
        </ThemedText>
      </View>
      <ThemedText themeColor="textSecondary">{headline(booking)}</ThemedText>
    </View>
  );
}

function WorkerBlock({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const w = booking.worker!;
  const rated = w.ratingCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Your worker ${w.fullName ?? ''}. View profile`}
      onPress={() => router.push(`/worker/${w.workerId}`)}
      style={({ pressed }) => [styles.worker, { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement }]}>
      <WorkerAvatar name={w.fullName} photoId={w.profilePhotoId} size={48} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" style={styles.workerName}>
          {w.fullName ?? 'HomeFixr worker'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {rated ? `${ratingLabel(w.ratingAverage, w.ratingCount)} · ` : ''}
          {experienceLabel(w.experienceYears)} experience
        </ThemedText>
      </View>
      <ThemedText type="smallBold" themeColor="primary">
        Profile
      </ThemedText>
    </Pressable>
  );
}

/** Two steps so a stray tap can't cancel: reveal, then confirm. */
function CancelControl({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const cancel = useCancelBooking(booking.id);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');

  if (!confirming) {
    return <Button title="Cancel booking" variant="ghost" onPress={() => setConfirming(true)} />;
  }
  return (
    <View style={styles.cancel}>
      <ThemedText type="smallBold">Cancel this booking?</ThemedText>
      {booking.worker ? (
        <ThemedText type="small" themeColor="textSecondary">
          {booking.worker.fullName ?? 'Your worker'} will be told straight away.
        </ThemedText>
      ) : null}
      <Input label="Reason (optional)" value={reason} onChangeText={setReason} maxLength={300} />
      {cancel.isError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(cancel.error)}
        </ThemedText>
      ) : null}
      <View style={styles.cancelActions}>
        <Button title="Keep booking" variant="secondary" onPress={() => setConfirming(false)} style={styles.flex} />
        <Button
          title="Yes, cancel"
          variant="danger"
          loading={cancel.isPending}
          onPress={() => cancel.mutate(reason.trim() || undefined)}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: Spacing.two },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  status: { fontSize: 28, lineHeight: 34, fontWeight: 700 },
  worker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  workerName: { fontSize: 16, lineHeight: 22 },
  details: { gap: Spacing.three },
  cancel: { gap: Spacing.two },
  cancelActions: { flexDirection: 'row', gap: Spacing.two },
});
