// Backup of everything the app keeps on the phone, as one JSON file: settings, history,
// the game in progress, the chess clock, and photos (embedded so they survive a phone change).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const DATA_KEYS = ['spearhead-prefs-v1', 'spearhead-history-v1', 'spearhead-game-v1', 'spearhead-clock-v1'];
const PHOTOS_KEY = 'spearhead-photos-v1';
const APP_ID = 'spearhead-companion';

interface BackupFile {
  app: typeof APP_ID;
  version: 1;
  exportedAt: string;
  /** Raw stored values, by storage key (null = nothing stored). */
  data: Record<string, string | null>;
  /** Photo key → data URI. */
  photos: Record<string, string>;
}

export interface BackupSummary {
  games: number;
  photos: number;
  inProgress: boolean;
}

async function photoAsDataUri(uri: string): Promise<string | null> {
  if (uri.startsWith('data:')) return uri;
  if (Platform.OS === 'web') return null;
  try {
    const f = new File(uri);
    if (!f.exists) return null;
    return `data:image/jpeg;base64,${await f.base64()}`;
  } catch {
    return null;
  }
}

async function buildBackup(): Promise<BackupFile> {
  const data: Record<string, string | null> = {};
  for (const k of DATA_KEYS) data[k] = await AsyncStorage.getItem(k);
  const stored = await AsyncStorage.getItem(PHOTOS_KEY);
  const photos: Record<string, string> = {};
  for (const [key, uri] of Object.entries<string>(stored ? JSON.parse(stored) : {})) {
    const d = await photoAsDataUri(uri);
    if (d) photos[key] = d;
  }
  return { app: APP_ID, version: 1, exportedAt: new Date().toISOString(), data, photos };
}

const fileName = () => `spearhead-backup-${new Date().toISOString().slice(0, 10)}.json`;

/** Creates the backup file and opens the share sheet (phone) or downloads it (web). */
export async function exportBackup(): Promise<BackupSummary> {
  const backup = await buildBackup();
  const json = JSON.stringify(backup);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    const file = new File(Paths.cache, fileName());
    if (file.exists) file.delete();
    file.create();
    await file.write(json);
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: fileName() });
  }
  return summarize(backup);
}

function summarize(b: BackupFile): BackupSummary {
  let games = 0;
  try {
    games = (JSON.parse(b.data['spearhead-history-v1'] ?? '[]') as unknown[]).length;
  } catch {}
  return { games, photos: Object.keys(b.photos).length, inProgress: !!b.data['spearhead-game-v1'] };
}

/** Lets the player pick a backup file; resolves to its text, or null if cancelled. */
export async function pickBackupText(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) return resolve(null);
        f.text().then(resolve, () => resolve(null));
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  }
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  return picked.result.text();
}

/** Checks a backup file before anything is replaced. Throws a readable error if it isn't one. */
export function parseBackup(text: string): { backup: BackupFile; summary: BackupSummary } {
  let b: BackupFile;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error('not-json');
  }
  if (!b || b.app !== APP_ID || typeof b.data !== 'object') throw new Error('not-backup');
  return { backup: b, summary: summarize(b) };
}

/** Replaces everything stored with the backup's content. The app must reload its state afterwards. */
export async function restoreBackup(b: BackupFile) {
  for (const k of DATA_KEYS) {
    const v = b.data[k];
    if (v === null || v === undefined) await AsyncStorage.removeItem(k);
    else await AsyncStorage.setItem(k, v);
  }
  const photos: Record<string, string> = {};
  if (Platform.OS === 'web') Object.assign(photos, b.photos ?? {});
  else {
    const dir = new Directory(Paths.document, 'photos');
    if (!dir.exists) dir.create();
    for (const [key, dataUri] of Object.entries(b.photos ?? {})) {
      const base64 = dataUri.split(',')[1];
      if (!base64) continue;
      const f = new File(dir, `${key.replace(/[^a-z0-9-]/gi, '_')}-restored-${Date.now()}.jpg`);
      f.create();
      await f.write(base64, { encoding: 'base64' });
      photos[key] = f.uri;
    }
  }
  await AsyncStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
}
