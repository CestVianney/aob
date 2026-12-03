import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import { setLanguage, type Lang } from '../i18n';

export interface Prefs {
  /** App language (ability texts stay in English). */
  language: Lang;
  /** Spearhead ids the player owns / plays. */
  favorites: string[];
  /** In the setup list, show only favourites. */
  onlyFavorites: boolean;
  /** Last regiment ability and enhancement picked, per Spearhead. */
  lastPicks: Record<string, { regimentId: string; enhancementId: string }>;
  /** Keep the screen on while a game is running. */
  keepAwake: boolean;
  /** Ask before leaving a step that still has usable, unused limited abilities. */
  warnUnused: boolean;
  /** Show the "To check" markers on uncertain data. */
  showVerify: boolean;
  /** Show which abilities unlock at the coming steps, so the player can prepare. */
  previewNext: boolean;
  /** Twist card names entered before, offered as shortcuts. */
  twistNames: string[];
  /** Chess clock in the game header. */
  showClock: boolean;
  /** Core-rule reminders triggered by the game state. */
  showReminders: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  language: 'en',
  favorites: [],
  onlyFavorites: false,
  lastPicks: {},
  keepAwake: true,
  warnUnused: false,
  showVerify: true,
  previewNext: true,
  showClock: true,
  showReminders: true,
  twistNames: [],
};

const STORAGE_KEY = 'spearhead-prefs-v1';

interface Ctx {
  prefs: Prefs;
  setPrefs: (update: Partial<Prefs>) => void;
  toggleFavorite: (spearheadId: string) => void;
  /**
   * Unmounts the whole app, runs `write` (e.g. restoring a backup into storage), then reloads
   * every provider from storage.
   */
  replaceAll: (write: () => Promise<void>) => Promise<void>;
}

const PrefsContext = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);
  /** Bumped after replaceAll so every provider below remounts and re-reads storage. */
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setState({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) }))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)).catch(() => {});
  }, [prefs, loaded]);

  const setPrefs = (update: Partial<Prefs>) => setState((p) => ({ ...p, ...update }));
  const toggleFavorite = (id: string) =>
    setState((p) => ({
      ...p,
      favorites: p.favorites.includes(id) ? p.favorites.filter((f) => f !== id) : [...p.favorites, id],
    }));

  const replaceAll = async (write: () => Promise<void>) => {
    setLoaded(false);
    // Let the tree unmount first, so nothing writes old state over the new one.
    await new Promise((r) => setTimeout(r, 50));
    try {
      await write();
    } finally {
      const raw = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
      setState(raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULT_PREFS);
      setEpoch((e) => e + 1);
      setLoaded(true);
    }
  };

  // Wait for the saved language, then remount everything when it changes so every text updates.
  if (!loaded) return null;
  setLanguage(prefs.language);
  return (
    <PrefsContext.Provider value={{ prefs, setPrefs, toggleFavorite, replaceAll }}>
      <Fragment key={`${prefs.language}-${epoch}`}>{children}</Fragment>
    </PrefsContext.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider');
  return ctx;
}
