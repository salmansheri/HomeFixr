import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BookingRow, ScopeTabs } from '@/components/booking-parts';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { jobStatusLabel } from '@/features/bookings/display';
import { useMyJobs } from '@/features/bookings/hooks';

export default function JobsScreen() {
  const [scope, setScope] = useState<'active' | 'past'>('active');
  const jobs = useMyJobs(scope);

  return (
    <Screen>
      <ScopeTabs value={scope} onChange={setScope} labels={{ active: 'Current', past: 'History' }} />
      {jobs.isPending ? (
        <LoadingState label="Loading jobs…" />
      ) : jobs.isError ? (
        <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
      ) : jobs.data.length === 0 ? (
        <EmptyState
          title={scope === 'active' ? 'No current jobs' : 'No finished jobs yet'}
          message={
            scope === 'active'
              ? 'Go online on the home screen. Job requests from customers near you show up there.'
              : 'Completed and cancelled jobs show up here.'
          }
        />
      ) : (
        <View style={styles.list}>
          {jobs.data.map((j) => (
            <BookingRow key={j.id} item={j} href={`/jobs/${j.id}`} statusText={jobStatusLabel(j.status)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
});
