import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { MIN_ACCOUNT_AGE } from '@/config/legal';

import { rangeBelow, type StoreAgeRange } from './age';

// Age range of the user according to the App Store (Declared Age Range) or Google Play (Age
// Signals). Laws such as California's AB 1043 want apps to ask at every launch and to act on the
// answer. The answer stays in memory: it is never stored on the device or sent to our server.

/** 'checking' until the store has answered (or could not); 'young' = below MIN_ACCOUNT_AGE. */
export type AgeSignal = 'checking' | 'ok' | 'young';

export const useAgeSignal = create<{ state: AgeSignal }>(() => ({ state: 'checking' }));

/** Syncing waits at most this long for the store. A later answer still counts. */
const WAIT_MS = 10_000;

async function storeAgeRange(): Promise<StoreAgeRange | null> {
  // Missing on the web and in Expo Go; importing the package there would crash the app.
  if (Platform.OS === 'web' || !requireOptionalNativeModule('ExpoAgeRange')) return null;
  const AgeRange = await import('expo-age-range');
  if (Platform.OS === 'ios') {
    // Ask only where Apple says an age law applies. Everyone else would see a needless prompt.
    if ((await AgeRange.isEligibleForAgeFeaturesAsync()) !== true) return null;
  } else if ((await AgeRange.requestAgeSignalsAccessAsync()) !== 'SHARED') {
    return null;
  }
  // The thresholds are for iOS; Google Play uses 0-12, 13-15, 16-17 and 18+ by default.
  return AgeRange.requestAgeRangeAsync({ threshold1: 13, threshold2: MIN_ACCOUNT_AGE, threshold3: 18 });
}

let started = false;

/** Asks the store once per app launch. Errors and refusals count as "not known", never as too young. */
export async function checkAgeSignal(): Promise<void> {
  if (started) return;
  started = true;
  const timer = setTimeout(() => useAgeSignal.setState((s) => (s.state === 'checking' ? { state: 'ok' } : s)), WAIT_MS);
  let young = false;
  try {
    const range = await storeAgeRange();
    young = !!range && rangeBelow(range, MIN_ACCOUNT_AGE);
  } catch {
    // Declined, not signed in to the store, no connection.
  }
  clearTimeout(timer);
  useAgeSignal.setState({ state: young ? 'young' : 'ok' });
}
