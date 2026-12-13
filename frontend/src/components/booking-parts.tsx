import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { createdLabel, statusLabel, statusTone, timeLabel, whenLabel } from '@/features/bookings/display';
import type { Booking, BookingStatus, BookingSummary } from '@/features/bookings/hooks';
import { useTheme } from '@/hooks/use-theme';

/** Status as a small tinted pill with a dot: colour carries meaning, the label carries it too. */
export function StatusPill({ status, label }: { status: BookingStatus; label?: string }) {
  const theme = useTheme();
  const tone = theme[statusTone(status)];
  return (
    <View style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.dot, { backgroundColor: tone }]} />
      <ThemedText type="smallBold" style={{ color: status === 'CANCELLED' ? theme.textSecondary : theme.text }}>
        {label ?? statusLabel(status)}
      </ThemedText>
    </View>
  );
}

const STEPS: { status: BookingStatus; label: string }[] = [
  { status: 'REQUESTED', label: 'Request sent' },
  { status: 'ACCEPTED', label: 'Worker assigned' },
  { status: 'ON_THE_WAY', label: 'On the way' },
  { status: 'IN_PROGRESS', label: 'Work started' },
  { status: 'COMPLETED', label: 'Job done' },
];

/** Vertical progress: steps reached so far (with times), then the one being waited for. Not for cancelled bookings. */
export function BookingSteps({ booking }: { booking: Booking }) {
  const theme = useTheme();
  const current = STEPS.findIndex((s) => s.status === booking.status);
  // The latest time each status was reached (a reassignment repeats ACCEPTED).
  const reachedAt = new Map<BookingStatus, string>();
  booking.timeline.forEach((e) => reachedAt.set(e.status, e.at));

  return (
    <View accessibilityRole="list">
      {STEPS.map((step, i) => {
        // Reached steps are done; the one being waited for is highlighted.
        const done = i <= current;
        const active = i === current + 1;
        const at = i <= current ? reachedAt.get(step.status) : undefined;
        const color = done ? theme.success : active ? theme.primary : theme.border;
        const last = i === STEPS.length - 1;
        return (
          <View
            key={step.status}
            style={styles.step}
            accessibilityLabel={`${step.label}${done ? ', done' : active ? ', next' : ''}`}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.node,
                  { borderColor: color, backgroundColor: done ? theme.success : theme.background },
                ]}>
                {done ? <MaterialCommunityIcons name="check" size={14} color={theme.onPrimary} /> : null}
                {active ? <View style={[styles.nodeCore, { backgroundColor: theme.primary }]} /> : null}
              </View>
              {!last ? (
                <View style={[styles.line, { backgroundColor: i < current ? theme.success : theme.border }]} />
              ) : null}
            </View>
            <View style={styles.stepText}>
              <ThemedText
                type={active ? 'smallBold' : 'small'}
                themeColor={done || active ? 'text' : 'textSecondary'}>
                {step.label}
              </ThemedText>
              {at ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.tabular}>
                  {timeLabel(new Date(at))}
                </ThemedText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** A booking or job in a list. `href` decides whether it opens the customer or the worker screen. */
export function BookingRow({
  item,
  href,
  statusText,
}: {
  item: BookingSummary;
  href: Href;
  statusText?: string;
}) {
  const theme = useTheme();
  const when = item.scheduledFor ? whenLabel(item.scheduledFor) : `Booked ${createdLabel(item.createdAt).toLowerCase()}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.serviceName}, ${statusText ?? statusLabel(item.status)}, ${when}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border, backgroundColor: pressed ? theme.backgroundElement : theme.background },
      ]}>
      <View style={styles.rowMain}>
        <View style={styles.rowTop}>
          <ThemedText type="smallBold" style={styles.rowTitle} numberOfLines={1}>
            {item.serviceName}
          </ThemedText>
          <StatusPill status={item.status} label={statusText} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {when}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[item.counterpartName, item.addressArea].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

/** A labelled fact on a detail screen: icon, small label, value. */
export function DetailLine({
  icon,
  label,
  children,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.detail}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.textSecondary} style={styles.detailIcon} />
      <View style={styles.flex}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {typeof children === 'string' ? <ThemedText>{children}</ThemedText> : children}
      </View>
    </View>
  );
}

/** Two-way segmented choice used for Active / Past tabs. */
export function ScopeTabs({
  value,
  onChange,
  labels = { active: 'Active', past: 'Past' },
}: {
  value: 'active' | 'past';
  onChange: (v: 'active' | 'past') => void;
  labels?: { active: string; past: string };
}) {
  const theme = useTheme();
  return (
    <View style={[styles.tabs, { backgroundColor: theme.backgroundElement }]} accessibilityRole="tablist">
      {(['active', 'past'] as const).map((v) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(v)}
            style={[styles.tab, on && { backgroundColor: theme.background }]}>
            <ThemedText type="smallBold" themeColor={on ? 'text' : 'textSecondary'}>
              {labels[v]}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  step: { flexDirection: 'row', gap: Spacing.three, minHeight: 52 },
  rail: { alignItems: 'center', width: 24 },
  node: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCore: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, marginVertical: Spacing.half },
  stepText: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingTop: Spacing.half },
  tabular: { fontVariant: ['tabular-nums'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  rowMain: { flex: 1, gap: Spacing.half },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.one },
  rowTitle: { flex: 1, fontSize: 16, lineHeight: 22 },
  detail: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  detailIcon: { marginTop: 2 },
  tabs: { flexDirection: 'row', padding: Spacing.one, borderRadius: Radius.md, gap: Spacing.one },
  tab: {
    flex: 1,
    minHeight: MinTouchTarget - Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
});
