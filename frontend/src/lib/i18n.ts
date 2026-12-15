import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Tamil and English. The language is the user's choice in their profile, defaulting to the
 * device's. Strings live in one table; screens call `const t = useT()` then `t('key')`.
 * Tamil texts: machine-written, to be checked by a native speaker before launch.
 * shortcut: in-house table instead of i18next; switch if plurals or many more languages are needed.
 */
export type Language = 'en' | 'ta';

const STRINGS = {
  // Shared states
  loading: { en: 'Loading…', ta: 'ஏற்றுகிறது…' },
  somethingWrong: { en: 'Something went wrong', ta: 'ஏதோ தவறு நடந்தது' },
  tryAgain: { en: 'Try again', ta: 'மீண்டும் முயற்சிக்கவும்' },
  // Home
  yourBookings: { en: 'Your bookings', ta: 'உங்கள் முன்பதிவுகள்' },
  yourJobs: { en: 'Your jobs', ta: 'உங்கள் வேலைகள்' },
  yourEarnings: { en: 'Your earnings', ta: 'உங்கள் வருமானம்' },
  yourProfile: { en: 'Your profile', ta: 'உங்கள் சுயவிவரம்' },
  helpAndSupport: { en: 'Help and support', ta: 'உதவி மற்றும் ஆதரவு' },
  // Help
  askAssistant: { en: 'Ask the assistant', ta: 'உதவியாளரிடம் கேளுங்கள்' },
  reportProblem: { en: 'Report a problem', ta: 'பிரச்சனையைப் புகாரளிக்கவும்' },
  inDanger: { en: 'In danger? Call 112', ta: 'ஆபத்தில் இருக்கிறீர்களா? 112 ஐ அழைக்கவும்' },
  yourRequests: { en: 'Your requests', ta: 'உங்கள் கோரிக்கைகள்' },
  commonQuestions: { en: 'Common questions', ta: 'பொதுவான கேள்விகள்' },
  termsAndPrivacy: { en: 'Terms and privacy', ta: 'விதிமுறைகள் மற்றும் தனியுரிமை' },
  // Booking actions
  message: { en: 'Message', ta: 'செய்தி அனுப்பு' },
  sos: { en: 'SOS', ta: 'SOS' },
  // Profile
  language: { en: 'Language', ta: 'மொழி' },
} satisfies Record<string, Record<Language, string>>;

export type StringKey = keyof typeof STRINGS;

const KEY = 'homefixr.language';

function deviceLanguage(): Language {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('ta') ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

let current: Language = deviceLanguage();
const listeners = new Set<() => void>();

/** Loads the saved choice; call once at startup. */
export async function loadLanguage() {
  const saved = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (saved === 'en' || saved === 'ta') setCurrent(saved);
}

export async function setLanguage(lang: Language) {
  setCurrent(lang);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, lang);
  else await SecureStore.setItemAsync(KEY, lang);
}

function setCurrent(lang: Language) {
  current = lang;
  listeners.forEach((l) => l());
}

export function useLanguage(): Language {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

export function useT() {
  const lang = useLanguage();
  return (key: StringKey) => STRINGS[key][lang];
}
