import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { OfferCard } from '@/components/offer-card';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { useOffers } from '@/features/bookings/hooks';

/** Where a "New job request" notification opens. */
export default function OfferScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const offers = useOffers();

  if (offers.isPending) return <Screen><LoadingState label="Loading job request…" /></Screen>;
  if (offers.isError) return <Screen><ErrorState error={offers.error} onRetry={() => offers.refetch()} /></Screen>;

  const offer = offers.data.find((o) => o.bookingId === id);
  return (
    <Screen>
      {offer ? (
        <OfferCard offer={offer} />
      ) : (
        <View style={styles.gone}>
          <EmptyState
            title="This job is no longer available"
            message="Another worker took it, the customer cancelled, or the time to accept ran out."
          />
          <Button title="See other requests" onPress={() => router.navigate('/home')} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gone: { gap: Spacing.two },
});
