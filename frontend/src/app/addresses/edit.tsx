import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LocationPicker } from '@/components/location/location-picker';
import { type Coords, guessPlace } from '@/components/location/use-current-location';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { type Address, useAddresses, useSaveAddress } from '@/features/addresses/hooks';
import { ADDRESS_LABELS } from '@/features/addresses/labels';
import { useTheme } from '@/hooks/use-theme';
import { fieldError, toUserMessage } from '@/lib/api/errors';

export default function EditAddressScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const addresses = useAddresses();
  if (id && addresses.isPending) return <LoadingState label="Loading address…" />;
  const existing = id ? addresses.data?.find((a) => a.id === id) : undefined;
  return <AddressForm key={existing?.id ?? 'new'} existing={existing} isFirst={(addresses.data?.length ?? 0) === 0} />;
}

function AddressForm({ existing, isFirst }: { existing?: Address; isFirst: boolean }) {
  const theme = useTheme();
  const save = useSaveAddress();
  const [label, setLabel] = useState<Address['label']>(existing?.label ?? 'HOME');
  const [coords, setCoords] = useState<Coords | null>(
    existing ? { latitude: existing.latitude, longitude: existing.longitude } : null,
  );
  const [line1, setLine1] = useState(existing?.line1 ?? '');
  const [line2, setLine2] = useState(existing?.line2 ?? '');
  const [landmark, setLandmark] = useState(existing?.landmark ?? '');
  const [city, setCity] = useState(existing?.city ?? '');
  const [pincode, setPincode] = useState(existing?.pincode ?? '');
  const [makeDefault, setMakeDefault] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  async function onPick(next: Coords) {
    setCoords(next);
    // Prefill only empty fields, so a reverse-geocoded guess never overwrites what the user typed.
    const guess = await guessPlace(next);
    if (guess.city) setCity((c) => c || guess.city!);
    if (guess.pincode && /^\d{6}$/.test(guess.pincode)) setPincode((p) => p || guess.pincode!);
    if (guess.line1) setLine1((l) => l || guess.line1!);
  }

  const errors = {
    location: !coords ? 'Set the location of this address.' : undefined,
    line1: !line1.trim() ? 'Enter your house number and street.' : undefined,
    city: !city.trim() ? 'Enter your town or city.' : undefined,
    pincode: !/^[1-9]\d{5}$/.test(pincode) ? 'Enter a valid 6-digit pincode.' : undefined,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const show = (key: keyof typeof errors) => (triedSubmit ? errors[key] : undefined);

  function submit() {
    setTriedSubmit(true);
    if (hasErrors || !coords) return;
    save.mutate(
      {
        id: existing?.id,
        input: {
          label,
          line1: line1.trim(),
          line2: line2.trim() || undefined,
          landmark: landmark.trim() || undefined,
          city: city.trim(),
          pincode,
          latitude: coords.latitude,
          longitude: coords.longitude,
          makeDefault: makeDefault || undefined,
        },
      },
      { onSuccess: () => router.back() },
    );
  }

  return (
    <Screen footer={<Button title="Save address" size="lg" loading={save.isPending} onPress={submit} />}>
      <ChipGroup
        label="Save as"
        options={ADDRESS_LABELS}
        selected={[label]}
        onToggle={(v) => setLabel(v)}
      />
      <View style={styles.block}>
        <ThemedText type="smallBold">Location</ThemedText>
        <LocationPicker value={coords} onChange={onPick} />
        {show('location') ? (
          <ThemedText type="small" style={{ color: theme.danger }}>
            {errors.location}
          </ThemedText>
        ) : null}
      </View>
      <Input
        label="House / flat no. and street"
        value={line1}
        onChangeText={setLine1}
        autoComplete="street-address"
        error={show('line1') ?? fieldError(save.error, 'line1')}
      />
      <Input label="Area (optional)" value={line2} onChangeText={setLine2} />
      <Input label="Landmark (optional)" value={landmark} onChangeText={setLandmark} placeholder="e.g. opposite the temple" />
      <View style={styles.row}>
        <Input
          label="Town / city"
          value={city}
          onChangeText={setCity}
          style={styles.flex}
          error={show('city') ?? fieldError(save.error, 'city')}
        />
        <Input
          label="Pincode"
          value={pincode}
          onChangeText={(t) => setPincode(t.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          maxLength={6}
          style={styles.pincode}
          error={show('pincode') ?? fieldError(save.error, 'pincode')}
        />
      </View>
      {!isFirst && !existing?.isDefault ? (
        <ChipGroup
          multiple
          options={[{ value: 'default', label: 'Make this my default address' }]}
          selected={makeDefault ? ['default'] : []}
          onToggle={() => setMakeDefault((d) => !d)}
        />
      ) : null}
      {save.isError && !save.error.message.includes('validation') ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(save.error)}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  flex: { flex: 1 },
  pincode: { width: 120 },
});
