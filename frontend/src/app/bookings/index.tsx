import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BookingRow, ScopeTabs } from '@/components/booking-parts';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { useMyBookings } from '@/features/bookings/hooks';

export default function BookingsScreen() {
  const [scope, setScope] = useState<'active' | 'past'>('active');
  const bookings = useMyBookings(scope);

  return (
    <Screen>
      <ScopeTabs value={scope} onChange={setScope} labels={{ active: 'Open', past: 'Past' }} />
      {bookings.isPending ? (
        <LoadingState label="Loading bookings…" />
      ) : bookings.isError ? (
        <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />
      ) : bookings.data.length === 0 ? (
        <View style={styles.empty}>
          <EmptyState
            title={scope === 'active' ? 'No open bookings' : 'No past bookings yet'}
            message={
              scope === 'active'
                ? 'Pick a service on the home screen to book a verified worker.'
                : 'Completed and cancelled bookings show up here.'
            }
          />
          {scope === 'active' ? <Button title="Find a service" onPress={() => router.navigate('/home')} /> : null}
        </View>
      ) : (
        <View style={styles.list}>
          {bookings.data.map((b) => (
            <BookingRow key={b.id} item={b} href={`/bookings/${b.id}`} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  empty: { gap: Spacing.two },
});
