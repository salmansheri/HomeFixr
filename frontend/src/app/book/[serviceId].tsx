import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useAddresses, type Address } from '@/features/addresses/hooks';
import { labelName } from '@/features/addresses/labels';
import { dayLabel, slotRange } from '@/features/bookings/display';
import { useBookingSlots, useCreateBooking, type Slot } from '@/features/bookings/hooks';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import { useService } from '@/features/catalog/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { ApiError, fieldError, toUserMessage } from '@/lib/api/errors';

type When = 'asap' | 'slot';

export default function BookScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const service = useService(Number(serviceId));
  const addresses = useAddresses();

  if (service.isPending || addresses.isPending) return <Screen><LoadingState /></Screen>;
  if (service.isError) return <Screen><ErrorState error={service.error} onRetry={() => service.refetch()} /></Screen>;
  if (addresses.isError) {
    return <Screen><ErrorState error={addresses.error} onRetry={() => addresses.refetch()} /></Screen>;
  }
  return <BookingForm serviceId={service.data.id} serviceName={service.data.name}
    price={`${formatPrice(service.data.basePrice)} ${priceUnitLabel(service.data.priceUnit)}`}
    categoryName={service.data.category.name} addresses={addresses.data} />;
}

function BookingForm({
  serviceId,
  serviceName,
  price,
  categoryName,
  addresses,
}: {
  serviceId: number;
  serviceName: string;
  price: string;
  categoryName: string;
  addresses: Address[];
}) {
  const theme = useTheme();
  const create = useCreateBooking();
  const slots = useBookingSlots();
  const [addressId, setAddressId] = useState(
    () => (addresses.find((a) => a.isDefault) ?? addresses[0])?.id ?? null,
  );
  const [when, setWhen] = useState<When>('asap');
  const [slotStart, setSlotStart] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const noWorkers = create.error instanceof ApiError && create.error.code === 'NO_WORKERS_NEARBY';
  const missingSlot = when === 'slot' && !slotStart;

  const submit = () => {
    if (!addressId || missingSlot) return;
    create.mutate(
      {
        serviceId,
        addressId,
        scheduledFor: when === 'slot' ? slotStart! : undefined,
        note: note.trim() || undefined,
      },
      { onSuccess: (b) => router.replace(`/bookings/${b.id}`) },
    );
  };

  const switchToSlot = () => {
    create.reset();
    setWhen('slot');
  };

  return (
    <Screen
      footer={
        <>
          {create.isError && !noWorkers ? (
            <ThemedText type="small" style={{ color: theme.danger }}>
              {toUserMessage(create.error)}
            </ThemedText>
          ) : null}
          <Button
            title={when === 'asap' ? 'Request a worker now' : 'Request this time'}
            size="lg"
            onPress={submit}
            loading={create.isPending}
            disabled={!addressId || missingSlot}
          />
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Verified workers nearby get your request. You can cancel until work starts.
          </ThemedText>
        </>
      }>
      <Stack.Screen options={{ title: `Book a ${categoryName.toLowerCase()}` }} />

      <View style={styles.header}>
        <ThemedText type="subtitle" style={styles.title}>
          {serviceName}
        </ThemedText>
        <ThemedText themeColor="textSecondary">Base price {price}</ThemedText>
      </View>

      <Section title="Where">
        {addresses.length === 0 ? (
          <Card onPress={() => router.push('/addresses/edit')} accessibilityLabel="Add an address">
            <ThemedText type="smallBold">Add an address first</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              The worker needs to know where to come.
            </ThemedText>
          </Card>
        ) : (
          <View style={styles.list} accessibilityRole="radiogroup">
            {addresses.map((a) => (
              <AddressOption key={a.id} address={a} selected={a.id === addressId} onPress={() => setAddressId(a.id)} />
            ))}
            <Button title="Add another address" variant="ghost" onPress={() => router.push('/addresses/edit')} />
          </View>
        )}
      </Section>

      <Section title="When">
        <ChipGroup<When>
          options={[
            { value: 'asap', label: 'As soon as possible' },
            { value: 'slot', label: 'Pick a time' },
          ]}
          selected={[when]}
          onToggle={(v) => {
            create.reset();
            setWhen(v);
          }}
        />
        {noWorkers ? (
          <Card>
            <ThemedText type="smallBold">No one is free right now</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {create.error?.message}
            </ThemedText>
            <Button title="Pick a time instead" variant="secondary" onPress={switchToSlot} />
          </Card>
        ) : null}
        {when === 'slot' ? (
          slots.isPending ? (
            <LoadingState label="Loading times…" />
          ) : slots.isError ? (
            <ErrorState error={slots.error} onRetry={() => slots.refetch()} />
          ) : (
            <SlotPicker slots={slots.data} selected={slotStart} onSelect={setSlotStart} />
          )
        ) : null}
      </Section>

      <Input
        label="Note for the worker (optional)"
        placeholder="What’s wrong? E.g. kitchen tap drips when closed"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
        error={fieldError(create.error, 'note')}
        style={styles.note}
      />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function AddressOption({ address, selected, onPress }: { address: Address; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${labelName(address.label)}, ${address.line1}, ${address.city}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          borderColor: selected ? theme.primary : theme.border,
          backgroundColor: pressed ? theme.backgroundElement : theme.background,
        },
      ]}>
      <MaterialCommunityIcons
        name={selected ? 'radiobox-marked' : 'radiobox-blank'}
        size={24}
        color={selected ? theme.primary : theme.textSecondary}
      />
      <View style={styles.flex}>
        <ThemedText type="smallBold">{labelName(address.label)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {[address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ')}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/** Day chips, then the 2-hour windows on that day. Times are shown in the phone's time zone. */
function SlotPicker({ slots, selected, onSelect }: { slots: Slot[]; selected: string | null; onSelect: (s: string) => void }) {
  const days = [...new Set(slots.map((s) => new Date(s.start).toDateString()))];
  const [day, setDay] = useState(() =>
    selected ? new Date(selected).toDateString() : days[0],
  );
  if (slots.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        No times are open in the next few days. Try “As soon as possible”.
      </ThemedText>
    );
  }
  const daySlots = slots.filter((s) => new Date(s.start).toDateString() === day);
  return (
    <View style={styles.section}>
      <ChipGroup
        options={days.map((d) => ({ value: d, label: dayLabel(new Date(d)) }))}
        selected={day ? [day] : []}
        onToggle={setDay}
      />
      <ChipGroup
        options={daySlots.map((s) => ({ value: s.start, label: slotRange(s.start, s.end) }))}
        selected={selected ? [selected] : []}
        onToggle={onSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { gap: Spacing.one },
  title: { fontSize: 28, lineHeight: 34 },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
  list: { gap: Spacing.two },
  option: {
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  note: { marginTop: Spacing.one },
});
