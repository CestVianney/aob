// Finished games, kept on the phone for the History tab.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { readClock } from '../ui/clock';
import { totalScore, type GameState } from './state';

const STORAGE_KEY = 'spearhead-history-v1';

export interface GameRecord {
  /** The game's startedAt timestamp: saving the same game again updates it. */
  id: number;
  /** When it finished (ms). */
  finishedAt: number;
  spearheadId: string;
  regimentId: string;
  enhancementId: string;
  oppSpearheadId?: string;
  score: { me: number[]; opp: number[] };
  /** Twist card names, per round (index 0 = round 1). */
  twists?: (string | null)[];
  /** Time spent by each player (ms), if the chess clock was used. */
  clock?: { me: number; opp: number };
}

export type Result = 'win' | 'draw' | 'loss';

export function resultOf(r: GameRecord): Result {
  const me = totalScore(r.score.me);
  const opp = totalScore(r.score.opp);
  return me > opp ? 'win' : me < opp ? 'loss' : 'draw';
}

interface Ctx {
  records: GameRecord[];
  saveGame: (game: GameState) => void;
  removeRecord: (id: number) => void;
}

const HistoryContext = createContext<Ctx | null>(null);

export function HistoryProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setRecords(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records)).catch(() => {});
  }, [records, loaded]);

  const saveGame = (game: GameState) => {
    const record: GameRecord = {
      id: game.startedAt,
      finishedAt: Date.now(),
      spearheadId: game.spearheadId,
      regimentId: game.regimentId,
      enhancementId: game.enhancementId,
      oppSpearheadId: game.opp?.spearheadId,
      score: { me: [...game.score.me], opp: [...game.score.opp] },
      twists: game.score.me.map((_, i) => game.twists[i + 1]?.name ?? null),
    };
    setRecords((rs) => [record, ...rs.filter((r) => r.id !== record.id)]);
    readClock(game.startedAt).then((c) => {
      if (!c || c.me + c.opp < 1000) return;
      setRecords((rs) => rs.map((r) => (r.id === record.id ? { ...r, clock: { me: c.me, opp: c.opp } } : r)));
    });
  };

  const removeRecord = (id: number) => setRecords((rs) => rs.filter((r) => r.id !== id));

  return <HistoryContext.Provider value={{ records, saveGame, removeRecord }}>{children}</HistoryContext.Provider>;
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used inside HistoryProvider');
  return ctx;
}
