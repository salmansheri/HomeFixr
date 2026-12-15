import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { paidOnLabel } from '@/components/payment-parts';
import { ThemedText } from '@/components/themed-text';
import { ChipGroup } from '@/components/ui/chip';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { MinTouchTarget, Spacing } from '@/constants/theme';
import { formatPrice } from '@/features/catalog/display';
import { useEarnings, type LedgerEntry } from '@/features/payments/hooks';
import { useTheme } from '@/hooks/use-theme';

type Filter = 'all' | 'payouts';

const ENTRY: Record<LedgerEntry['type'], { label: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name'] }> = {
  EARNING: { label: 'Online payment', icon: 'cellphone-check' },
  COMMISSION: { label: 'Commission on cash job', icon: 'cash' },
  REFUND: { label: 'Refund to customer', icon: 'cash-refund' },
  PAYOUT: { label: 'Paid to you', icon: 'bank-transfer-in' },
  SETTLEMENT: { label: 'You paid HomeFixr', icon: 'bank-transfer-out' },
};

export default function EarningsScreen() {
  const earnings = useEarnings();
  const [filter, setFilter] = useState<Filter>('all');

  if (earnings.isPending) return <Screen><LoadingState label="Loading earnings…" /></Screen>;
  if (earnings.isError) return <Screen><ErrorState error={earnings.error} onRetry={() => earnings.refetch()} /></Screen>;

  const { balance, entries } = earnings.data;
  const shown = filter === 'payouts' ? entries.filter((e) => e.type === 'PAYOUT' || e.type === 'SETTLEMENT') : entries;
  return (
    <Screen>
      <Balance balance={balance} />
      <ChipGroup<Filter>
        options={[
          { value: 'all', label: 'Everything' },
          { value: 'payouts', label: 'Payouts' },
        ]}
        selected={[filter]}
        onToggle={setFilter}
      />
      {shown.length === 0 ? (
        <EmptyState
          title={filter === 'payouts' ? 'No payouts yet' : 'Nothing here yet'}
          message={
            filter === 'payouts'
              ? 'When HomeFixr pays you, or you pay HomeFixr, it shows up here.'
              : 'Payments for your completed jobs show up here.'
          }
        />
      ) : (
        <View accessibilityRole="list">
          {shown.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function Balance({ balance }: { balance: number }) {
  const owed = balance > 0;
  const owing = balance < 0;
  return (
    <View style={styles.balance} accessibilityLiveRegion="polite">
      <ThemedText type="small" themeColor="textSecondary">
        {owed ? 'HomeFixr owes you' : owing ? 'You owe HomeFixr' : 'All settled'}
      </ThemedText>
      <ThemedText style={[styles.balanceAmount, styles.tabular]}>{formatPrice(Math.abs(balance))}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {owed
          ? 'Your share of online payments, after commission. HomeFixr pays it out to you.'
          : owing
            ? 'Commission on jobs the customer paid you in cash. Settle it with HomeFixr.'
            : 'Online payments add to this; commission on cash jobs takes from it.'}
      </ThemedText>
    </View>
  );
}

function EntryRow({ entry: e }: { entry: LedgerEntry }) {
  const theme = useTheme();
  const kind = ENTRY[e.type];
  const positive = e.amount > 0;
  const amount = `${positive ? '+' : '−'} ${formatPrice(Math.abs(e.amount))}`;
  // Job entries carry a full sentence from the server ("Online payment for Tap repair"); use it as the title.
  const jobEntry = e.bookingId != null;
  const title = jobEntry && e.note ? e.note : kind.label;
  const detail = jobEntry ? '' : [e.note, e.reference ? `Ref ${e.reference}` : null].filter(Boolean).join(' · ');
  const body = (
    <>
      <MaterialCommunityIcons name={kind.icon} size={22} color={theme.textSecondary} />
      <View style={styles.flex}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {detail ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {detail}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {paidOnLabel(e.createdAt)}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={[styles.tabular, { color: positive ? theme.success : theme.text }]}>
        {amount}
      </ThemedText>
    </>
  );
  const rowStyle = [styles.row, { borderBottomColor: theme.border }];
  if (!e.bookingId) {
    return (
      <View style={rowStyle} accessibilityLabel={`${title}, ${amount}`}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${amount}. Open the job`}
      onPress={() => router.push(`/jobs/${e.bookingId}`)}
      style={({ pressed }) => [rowStyle, pressed && { backgroundColor: theme.backgroundElement }]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: Spacing.half },
  tabular: { fontVariant: ['tabular-nums'] },
  balance: { gap: Spacing.one },
  balanceAmount: { fontSize: 36, lineHeight: 42, fontWeight: 700 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: MinTouchTarget,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
