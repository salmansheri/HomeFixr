import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { type Coords, useCurrentLocation } from './use-current-location';

export const DEFAULT_CENTER: Coords = { latitude: 11.0168, longitude: 76.9558 };

/** Web dev build: react-native-maps has no web support, so only "use my location" is offered. */
export function LocationPicker({
  value,
  onChange,
}: {
  value: Coords | null;
  onChange: (coords: Coords) => void;
  hint?: string;
}) {
  const theme = useTheme();
  const { locate, locating, error } = useCurrentLocation();
  return (
    <View style={styles.wrap}>
      <Card>
        <ThemedText type="smallBold">Location</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {value
            ? `Set: ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}`
            : 'The map picker is available in the Android app.'}
        </ThemedText>
      </Card>
      <Button
        title="Use my current location"
        variant="ghost"
        loading={locating}
        onPress={async () => {
          const c = await locate();
          if (c) onChange(c);
        }}
      />
      {!value ? <Button title="Use the town centre" variant="secondary" onPress={() => onChange(DEFAULT_CENTER)} /> : null}
      {error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: Spacing.two } });
