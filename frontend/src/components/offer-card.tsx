import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import { countdown, whenLabel } from '@/features/bookings/display';
import { useAcceptOffer, useDeclineOffer, type Offer } from '@/features/bookings/hooks';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { ApiError, toUserMessage } from '@/lib/api/errors';

/**
 * A job request with a live countdown. First worker to accept gets the job; the exact address is
 * revealed after accepting. Disappears by itself when the time runs out.
 */
export function OfferCard({ offer }: { offer: Offer }) {
  const theme = useTheme();
  const now = useNow(1000);
  const accept = useAcceptOffer((b) => router.push(`/jobs/${b.id}`));
  const decline = useDeclineOffer();

  const expiresAt = Date.parse(offer.expiresAt);
  const offeredAt = Date.parse(offer.offeredAt);
  const left = expiresAt - now;
  const fraction = Math.max(0, Math.min(1, left / Math.max(1, expiresAt - offeredAt)));
  const urgent = left < 15_000;
  const lost = accept.error instanceof ApiError && ['BOOKING_TAKEN', 'OFFER_EXPIRED'].includes(accept.error.code);

  if (left <= 0 && !accept.isPending && !accept.isError) return null;

  const onAccept = () => accept.mutate(offer.bookingId);

  return (
    <View
      style={[styles.card, { borderColor: urgent ? theme.danger : theme.primary, backgroundColor: theme.background }]}
      accessibilityLabel={`Job request: ${offer.serviceName}, ${offer.distanceKm.toFixed(1)} kilometres away, ${countdown(left)} left to accept`}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <ThemedText style={styles.service} numberOfLines={2}>
            {offer.serviceName}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {formatPrice(offer.basePrice)} {priceUnitLabel(offer.priceUnit)}
          </ThemedText>
        </View>
        <View style={styles.timer} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ThemedText style={[styles.timerText, { color: urgent ? theme.danger : theme.text }]}>
            {countdown(left)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            to accept
          </ThemedText>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View
          style={[styles.fill, { width: `${fraction * 100}%`, backgroundColor: urgent ? theme.danger : theme.primary }]}
        />
      </View>

      <View style={styles.facts}>
        <Fact icon="map-marker-distance" text={`${offer.distanceKm.toFixed(1)} km away · ${offer.area}`} />
        <Fact icon="clock-outline" text={whenLabel(offer.scheduledFor)} />
        {offer.note ? <Fact icon="message-text-outline" text={`“${offer.note}”`} /> : null}
      </View>

      {accept.isError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {lost ? accept.error.message : toUserMessage(accept.error)}
        </ThemedText>
      ) : null}

      {lost ? null : (
        <View style={styles.actions}>
          <Button
            title="Decline"
            variant="ghost"
            onPress={() => decline.mutate(offer.bookingId)}
            disabled={accept.isPending || left <= 0}
            style={styles.decline}
          />
          <Button
            title="Accept job"
            onPress={onAccept}
            loading={accept.isPending}
            disabled={left <= 0}
            size="lg"
            style={styles.accept}
          />
        </View>
      )}
    </View>
  );
}

function Fact({ icon, text }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.fact}>
      <MaterialCommunityIcons name={icon} size={18} color={theme.textSecondary} />
      <ThemedText type="small" style={styles.flex}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    borderWidth: 2,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  top: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  service: { fontSize: 18, lineHeight: 24, fontWeight: 700 },
  timer: { alignItems: 'flex-end' },
  timerText: { fontSize: 24, lineHeight: 28, fontWeight: 700, fontVariant: ['tabular-nums'] },
  track: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: -Spacing.one },
  fill: { height: 4 },
  facts: { gap: Spacing.two },
  fact: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: Spacing.two },
  decline: { flex: 1 },
  accept: { flex: 2 },
});
