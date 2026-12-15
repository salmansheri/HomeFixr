import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

/** For a booking or job: "Report a problem", plus chat and SOS while a worker is assigned and the job isn't finished. */
export function SupportLinks({ bookingId, status }: { bookingId: string; status: string }) {
  const t = useT();
  const live = status === 'ACCEPTED' || status === 'ON_THE_WAY' || status === 'IN_PROGRESS';
  return (
    <View style={styles.row}>
      {live ? (
        <Button
          title={t('message')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/chat/[bookingId]', params: { bookingId } })}
        />
      ) : null}
      <Button
        title={t('reportProblem')}
        variant="ghost"
        onPress={() => router.push({ pathname: '/support/report', params: { bookingId } })}
      />
      {live ? (
        <Button
          title={t('sos')}
          variant="danger"
          onPress={() => router.push({ pathname: '/support/report', params: { bookingId, sos: '1' } })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'space-between' },
});
