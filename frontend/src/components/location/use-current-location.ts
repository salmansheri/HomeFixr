import * as Location from 'expo-location';
import { useState } from 'react';

export type Coords = { latitude: number; longitude: number };
export type PlaceGuess = { city?: string; pincode?: string; line1?: string };

const FIX_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Location timed out')), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e: unknown) => { clearTimeout(timer); reject(e); },
    );
  });
}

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
      if (!(await Location.hasServicesEnabledAsync())) {
        setError('Location is switched off on your phone. Turn it on, or move the map pin yourself.');
        return null;
      }
      // A fresh fix can take minutes indoors (Android never times out on its own), so use a recent
      // cached position when there is one, and give a fresh fix a bounded wait.
      const recent = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000, requiredAccuracy: 200 });
      const pos = recent ?? (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), FIX_TIMEOUT_MS));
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
    const [place] = await withTimeout(Location.reverseGeocodeAsync(coords), FIX_TIMEOUT_MS);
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
