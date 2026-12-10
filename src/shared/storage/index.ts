import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Thin AsyncStorage wrapper. Falls back to an in-memory Map when
 * storage is unavailable so the app keeps working in memory.
 */
const memoryFallback = new Map<string, string>();
let storageAvailable = true;

export async function getItem(key: string): Promise<string | null> {
  if (!storageAvailable) {
    return memoryFallback.get(key) ?? null;
  }

  try {
    return await AsyncStorage.getItem(key);
  } catch {
    storageAvailable = false;
    return memoryFallback.get(key) ?? null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  memoryFallback.set(key, value);

  if (!storageAvailable) {
    return;
  }

  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    storageAvailable = false;
  }
}

export async function removeItem(key: string): Promise<void> {
  memoryFallback.delete(key);

  if (!storageAvailable) {
    return;
  }

  try {
    await AsyncStorage.removeItem(key);
  } catch {
    storageAvailable = false;
  }
}
