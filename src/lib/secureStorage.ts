import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Session storage for Supabase Auth. On iOS/Android the tokens go into the Keychain /
 * Android Keystore (expo-secure-store) instead of plain AsyncStorage. SecureStore values
 * should stay under ~2 KB, so long values are split into chunks.
 * Web (dev only) falls back to AsyncStorage.
 */
const CHUNK = 1800;
// SecureStore keys may only contain letters, digits, ".", "-" and "_".
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');
const countKey = (key: string) => `${safe(key)}.n`;
const chunkKey = (key: string, i: number) => `${safe(key)}.${i}`;

async function removeChunks(key: string) {
  const n = Number(await SecureStore.getItemAsync(countKey(key))) || 0;
  for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(chunkKey(key, i));
  await SecureStore.deleteItemAsync(countKey(key));
}

async function setSecure(key: string, value: string) {
  await removeChunks(key);
  const n = Math.max(1, Math.ceil(value.length / CHUNK));
  for (let i = 0; i < n; i++) await SecureStore.setItemAsync(chunkKey(key, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
  await SecureStore.setItemAsync(countKey(key), String(n));
}

async function getSecure(key: string): Promise<string | null> {
  const raw = await SecureStore.getItemAsync(countKey(key));
  if (raw === null) {
    // One-time move of a session saved by older builds in AsyncStorage.
    const legacy = await AsyncStorage.getItem(key);
    if (legacy !== null) {
      await setSecure(key, legacy);
      await AsyncStorage.removeItem(key);
    }
    return legacy;
  }
  const n = Number(raw) || 0;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const part = await SecureStore.getItemAsync(chunkKey(key, i));
    if (part === null) return null;
    parts.push(part);
  }
  return parts.join('');
}

export const secureSessionStorage =
  Platform.OS === 'web'
    ? AsyncStorage
    : {
        getItem: getSecure,
        setItem: setSecure,
        removeItem: async (key: string) => {
          await removeChunks(key);
          await AsyncStorage.removeItem(key);
        },
      };
