import * as FileSystem from 'expo-file-system';

import { createId } from '@/utils/id';

const PHOTO_DIR = `${FileSystem.documentDirectory}faceforward-photos/`;

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  }
}

/**
 * Copy a freshly captured photo (which lives in the cache and may be purged)
 * into FaceForward's persistent document directory, returning the stable uri.
 */
export async function persistPhoto(tempUri: string): Promise<string> {
  await ensureDir();
  const dest = `${PHOTO_DIR}${createId()}.jpg`;
  await FileSystem.copyAsync({ from: tempUri, to: dest });
  return dest;
}

/** Best-effort delete of a stored photo. */
export async function deletePhoto(uri: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // ignore — a missing file is fine.
  }
}
