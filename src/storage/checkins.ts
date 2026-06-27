import AsyncStorage from '@react-native-async-storage/async-storage';

import { CheckIn } from '@/types';

const STORAGE_KEY = 'faceforward:checkins:v1';

/** Load all check-ins (unsorted). Returns [] on first run or parse failure. */
export async function loadCheckIns(): Promise<CheckIn[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CheckIn[];
  } catch (err) {
    console.warn('[FaceForward] Failed to load check-ins:', err);
    return [];
  }
}

/** Persist the full set of check-ins. */
export async function saveCheckIns(checkIns: CheckIn[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(checkIns));
  } catch (err) {
    console.warn('[FaceForward] Failed to save check-ins:', err);
    throw err;
  }
}

/** Remove everything (used by the "reset" action in Settings/dev). */
export async function clearCheckIns(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
