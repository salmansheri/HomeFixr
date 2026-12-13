import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { type Coords, useCurrentLocation } from './use-current-location';

/** Fallback centre (Coimbatore) until the launch town is decided or the phone gives a location. */
export const DEFAULT_CENTER: Coords = { latitude: 11.0168, longitude: 76.9558 };
const DELTA = 0.005;

/**
 * Map with a fixed pin in the middle: the user drags the map until the pin sits on their door.
 * Google Maps on Android (works in Expo Go; release builds need an API key in app config).
 */
export function LocationPicker({
  value,
  onChange,
  hint = 'Drag the map so the pin sits on your door.',
}: {
  value: Coords | null;
  onChange: (coords: Coords) => void;
  hint?: string;
}) {
  const theme = useTheme();
  const map = useRef<MapView>(null);
  const { locate, locating, error } = useCurrentLocation();
  const center = value ?? DEFAULT_CENTER;

  useEffect(() => {
    if (value) map.current?.animateToRegion({ ...value, latitudeDelta: DELTA, longitudeDelta: DELTA }, 300);
  }, [value]);

  async function useMyLocation() {
    const coords = await locate();
    if (coords) onChange(coords);
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.mapBox, { borderColor: theme.border }]}>
        <MapView
          ref={map}
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFill}
          initialRegion={{ ...center, latitudeDelta: DELTA, longitudeDelta: DELTA }}
          onRegionChangeComplete={(r: Region, details) => {
            if (details?.isGesture !== false) onChange({ latitude: r.latitude, longitude: r.longitude });
          }}
          showsUserLocation
          toolbarEnabled={false}
        />
        <View pointerEvents="none" style={styles.pinLayer}>
          <View style={[styles.pinHead, { backgroundColor: theme.primary, borderColor: theme.onPrimary }]} />
          <View style={[styles.pinStem, { backgroundColor: theme.primary }]} />
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {hint}
      </ThemedText>
      <Button title="Use my current location" variant="ghost" loading={locating} onPress={useMyLocation} />
      {error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  mapBox: {
    height: 260,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
  pinLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 28,
  },
  pinHead: { width: 24, height: 24, borderRadius: 12, borderWidth: 3 },
  pinStem: { width: 3, height: 16 },
});
