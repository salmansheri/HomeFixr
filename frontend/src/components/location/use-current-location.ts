import * as Location from 'expo-location';
import { useState } from 'react';

export type Coords = { latitude: number; longitude: number };
export type PlaceGuess = { city?: string; pincode?: string; line1?: string };

/** Asks for permission and reads the phone's position once. Errors are plain-language messages. */
export function useCurrentLocation() {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function locate(): Promise<Coords | null> {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is off. Move the map pin to your address instead.');
        return null;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    } catch {
      setError("Couldn't get your location. Check that location is on, or move the pin yourself.");
      return null;
    } finally {
      setLocating(false);
    }
  }

  return { locate, locating, error };
}

/** Best-effort city and pincode for a point, to prefill the address form. */
export async function guessPlace(coords: Coords): Promise<PlaceGuess> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (!place) return {};
    return {
      city: place.city ?? place.subregion ?? place.district ?? undefined,
      pincode: place.postalCode?.replace(/\s/g, '') ?? undefined,
      line1: [place.streetNumber, place.street].filter(Boolean).join(' ') || place.name || undefined,
    };
  } catch {
    return {};
  }
}
