import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { dayLabel, timeLabel } from '@/features/bookings/display';
import type { Booking } from '@/features/bookings/hooks';
import { formatPrice } from '@/features/catalog/display';
import {
  useConfirmCash,
  usePayOnline,
  usePayment,
  useReview,
  type Payment,
} from '@/features/payments/hooks';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

export function paidOnLabel(iso: string): string {
  const d = new Date(iso);
  return `${dayLabel(d)}, ${timeLabel(d)}`;
}

function methodLabel(p: Payment): string {
  return p.method === 'CASH' ? 'Cash' : 'Online (UPI or card)';
}

/** "₹199 per visit" or "₹150 × 3 hours". */
function chargeLabel(p: Payment): string {
  return p.billedHours == null
    ? `${formatPrice(p.basePrice)} per visit`
    : `${formatPrice(p.basePrice)} × ${p.billedHours} ${p.billedHours === 1 ? 'hour' : 'hours'}`;
}

/** Under the amount due: the service, plus the hours sum for hourly work. */
function dueDetail(p: Payment): string {
  return p.billedHours == null ? p.serviceName : `${p.serviceName} · ${chargeLabel(p)}`;
}

/** A label and an amount on one line; amounts line up in tabular figures. */
function MoneyRow({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <View style={styles.moneyRow}>
      <ThemedText type={strong ? 'smallBold' : 'small'} themeColor={strong ? 'text' : 'textSecondary'} style={styles.flex}>
        {label}
      </ThemedText>
      <ThemedText type={strong ? 'smallBold' : 'small'} style={[styles.tabular, tone ? { color: tone } : null]}>
        {value}
      </ThemedText>
    </View>
  );
}

function ErrorText({ error }: { error: unknown }) {
  const theme = useTheme();
  return (
    <ThemedText type="small" style={{ color: theme.danger }}>
      {toUserMessage(error)}
    </ThemedText>
  );
}

/** The receipt, for customer and worker alike; the worker also sees commission and their earning. */
function Receipt({ payment: p }: { payment: Payment }) {
  const theme = useTheme();
  const refunded = p.refundedAmount > 0;
  const fullyRefunded = p.status === 'REFUNDED';
  const forWorker = p.commissionAmount != null && p.workerEarning != null;
  return (
    <View style={[styles.receipt, { borderColor: theme.border }]} accessibilityLabel={`Receipt ${p.receiptNumber}`}>
      <View style={styles.receiptHead}>
        <MaterialCommunityIcons
          name={fullyRefunded ? 'cash-refund' : 'check-circle'}
          size={24}
          color={fullyRefunded ? theme.textSecondary : theme.success}
        />
        <View style={styles.flex}>
          <ThemedText type="smallBold" style={styles.receiptTitle}>
            {fullyRefunded ? 'Refunded' : refunded ? 'Paid, part refunded' : 'Paid'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`Receipt ${p.receiptNumber} · ${paidOnLabel(p.paidAt!)}`}
          </ThemedText>
        </View>
      </View>
      <View style={[styles.rule, { backgroundColor: theme.border }]} />
      <MoneyRow label={p.serviceName} value={chargeLabel(p)} />
      <MoneyRow label="Paid by" value={methodLabel(p)} />
      <MoneyRow label="Total" value={formatPrice(p.amount)} strong />
      {refunded ? (
        <MoneyRow
          label={forWorker ? 'Refunded to the customer' : 'Refunded to you'}
          value={`− ${formatPrice(p.refundedAmount)}`}
        />
      ) : null}
      {forWorker ? (
        <>
          <View style={[styles.rule, { backgroundColor: theme.border }]} />
          <MoneyRow label="HomeFixr commission" value={`− ${formatPrice(p.commissionAmount!)}`} />
          <MoneyRow
            label={refunded ? 'Your earning after refunds' : 'Your earning'}
            value={formatPrice(p.workerEarning!)}
            strong
            tone={theme.success}
          />
        </>
      ) : null}
    </View>
  );
}

// --- Customer ---

/** Pay for a completed booking, then show the receipt. */
export function CustomerPayment({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const [awaiting, setAwaiting] = useState(false);
  const payment = usePayment(booking.id, booking.status === 'COMPLETED', awaiting);
  const payOnline = usePayOnline(booking.id);

  if (booking.status !== 'COMPLETED' || !payment.data) {
    return payment.isError ? <ErrorText error={payment.error} /> : null;
  }
  const p = payment.data;
  if (p.status !== 'DUE') return <Receipt payment={p} />;

  const worker = booking.worker?.fullName ?? 'your worker';
  return (
    <View style={styles.section} accessibilityLiveRegion="polite">
      <View style={styles.due}>
        <ThemedText type="small" themeColor="textSecondary">
          To pay
        </ThemedText>
        <ThemedText style={[styles.dueAmount, styles.tabular]}>{formatPrice(p.amount)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {dueDetail(p)}
        </ThemedText>
      </View>
      <Button
        title={awaiting ? 'Open the payment page again' : 'Pay online · UPI or card'}
        size="lg"
        variant={awaiting ? 'secondary' : 'primary'}
        loading={payOnline.isPending}
        onPress={() => payOnline.mutate(undefined, { onSuccess: () => setAwaiting(true) })}
      />
      {payOnline.isError ? <ErrorText error={payOnline.error} /> : null}
      {awaiting ? (
        <ThemedText type="small" themeColor="textSecondary">
          Finish paying in the browser, then come back. This page updates by itself.
        </ThemedText>
      ) : null}
      {payOnline.data?.testMode ? (
        <ThemedText type="small" themeColor="textSecondary">
          Test mode: no real money is charged.
        </ThemedText>
      ) : null}
      <View style={styles.cashNote}>
        <MaterialCommunityIcons name="cash" size={20} color={theme.textSecondary} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
          {`Paying cash? Give ${formatPrice(p.amount)} to ${worker}. They confirm it in their app and your receipt shows up here.`}
        </ThemedText>
      </View>
    </View>
  );
}

const STAR_WORDS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Excellent'];

/** Rate and review a completed booking once; afterwards, show what was given. */
export function ReviewBlock({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const review = useReview(booking.id);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');

  if (booking.review) {
    return (
      <View style={styles.section}>
        <ThemedText type="smallBold">Your review</ThemedText>
        <Stars value={booking.review.stars} />
        {booking.review.comment ? <ThemedText themeColor="textSecondary">{`“${booking.review.comment}”`}</ThemedText> : null}
      </View>
    );
  }
  if (!booking.canReview) return null;

  const name = booking.worker?.fullName ?? 'your worker';
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{`How did ${name} do?`}</ThemedText>
      <View style={styles.starRow} accessibilityRole="radiogroup" accessibilityLabel="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}, ${STAR_WORDS[n]}`}
            accessibilityState={{ checked: stars === n }}
            onPress={() => setStars(n)}
            hitSlop={4}
            style={styles.starButton}>
            <MaterialCommunityIcons
              name={n <= stars ? 'star' : 'star-outline'}
              size={36}
              color={n <= stars ? theme.primary : theme.textSecondary}
            />
          </Pressable>
        ))}
      </View>
      {stars > 0 ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {STAR_WORDS[stars]}
          </ThemedText>
          <Input
            label="Anything to add? (optional)"
            placeholder="What went well, or what could be better"
            value={comment}
            onChangeText={setComment}
            maxLength={500}
            multiline
          />
          {review.isError ? <ErrorText error={review.error} /> : null}
          <Button
            title="Send review"
            loading={review.isPending}
            onPress={() => review.mutate({ stars, comment: comment.trim() || undefined })}
          />
        </>
      ) : null}
    </View>
  );
}

function Stars({ value }: { value: number }) {
  const theme = useTheme();
  return (
    <View style={styles.starRow} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <MaterialCommunityIcons
          key={n}
          name={n <= value ? 'star' : 'star-outline'}
          size={22}
          color={n <= value ? theme.primary : theme.border}
        />
      ))}
    </View>
  );
}

// --- Worker ---

/** On a completed job: confirm cash, or see what the job paid. */
export function WorkerPayment({ job }: { job: Booking }) {
  const payment = usePayment(job.id, job.status === 'COMPLETED');
  if (job.status !== 'COMPLETED' || !payment.data) {
    return payment.isError ? <ErrorText error={payment.error} /> : null;
  }
  const p = payment.data;
  if (p.status !== 'DUE') return <Receipt payment={p} />;
  return (
    <View style={styles.section}>
      <View style={styles.due}>
        <ThemedText type="small" themeColor="textSecondary">
          To collect
        </ThemedText>
        <ThemedText style={[styles.dueAmount, styles.tabular]}>{formatPrice(p.amount)}</ThemedText>
        {p.billedHours != null ? (
          <ThemedText type="small" themeColor="textSecondary">
            {chargeLabel(p)}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        If {job.customerName ?? 'the customer'} pays online, it shows up here by itself. If they pay you cash, confirm
        it below.
      </ThemedText>
    </View>
  );
}

/** Footer control for a completed, unpaid job. Two steps, like completing the job. */
export function CashReceivedControl({ job }: { job: Booking }) {
  const payment = usePayment(job.id, job.status === 'COMPLETED');
  const confirm = useConfirmCash(job.id);
  const [asking, setAsking] = useState(false);
  if (payment.data?.status !== 'DUE') return null;
  const amount = formatPrice(payment.data.amount);

  if (!asking) {
    return <Button title={`Customer paid me ${amount} in cash`} size="lg" onPress={() => setAsking(true)} />;
  }
  return (
    <>
      <ThemedText type="smallBold">{`Did you receive ${amount} in cash?`}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        The customer gets their receipt. HomeFixr’s commission on this job is added to what you owe. This can’t be
        undone.
      </ThemedText>
      {confirm.isError ? <ErrorText error={confirm.error} /> : null}
      <View style={styles.row}>
        <Button title="Not yet" variant="secondary" onPress={() => setAsking(false)} style={styles.flex} />
        <Button title="Yes, I have it" loading={confirm.isPending} onPress={() => confirm.mutate()} style={styles.flex} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: Spacing.two },
  tabular: { fontVariant: ['tabular-nums'] },
  section: { gap: Spacing.three },
  due: { gap: Spacing.one },
  dueAmount: { fontSize: 36, lineHeight: 42, fontWeight: 700 },
  cashNote: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  receipt: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  receiptHead: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  receiptTitle: { fontSize: 16, lineHeight: 22 },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.one },
  moneyRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'baseline' },
  starRow: { flexDirection: 'row', gap: Spacing.one },
  starButton: { minWidth: MinTouchTarget, minHeight: MinTouchTarget, alignItems: 'center', justifyContent: 'center' },
});
