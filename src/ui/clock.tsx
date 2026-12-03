// Chess clock: time spent by each player, following the active player of the current step.
// Kept apart from the game state so Undo never rewinds time.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Player } from '../game/timeline';
import { styles } from './components';
import { C } from './theme';
import { t } from '../i18n';

const STORAGE_KEY = 'spearhead-clock-v1';

export interface ClockState {
  /** The game's startedAt: a new game starts a new clock. */
  gameId: number;
  me: number;
  opp: number;
  paused: boolean;
}

export function formatClock(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Saved clock of a game, for the history (null if none). */
export async function readClock(gameId: number): Promise<ClockState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const c = raw ? (JSON.parse(raw) as ClockState) : null;
    return c && c.gameId === gameId ? c : null;
  } catch {
    return null;
  }
}

/**
 * `active`: whose time is running (null = nobody, e.g. start of round or game over).
 * `labels`: what to call each side.
 */
export function ChessClock({ gameId, active, labels }: { gameId: number; active: Player | null; labels: Record<Player, string> }) {
  const [clock, setClock] = useState<ClockState>({ gameId, me: 0, opp: 0, paused: false });
  const [loaded, setLoaded] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    let alive = true;
    readClock(gameId).then((c) => {
      if (!alive) return;
      setClock(c ?? { gameId, me: 0, opp: 0, paused: false });
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [gameId]);

  const running = loaded && !clock.paused && active ? active : null;

  // Every second, add the elapsed time to the running side (and once more when it stops).
  useEffect(() => {
    if (!running) return;
    last.current = Date.now();
    const add = () => {
      const now = Date.now();
      const delta = now - last.current;
      last.current = now;
      setClock((c) => ({ ...c, [running]: c[running] + delta }));
    };
    const id = setInterval(add, 1000);
    return () => {
      clearInterval(id);
      add();
    };
  }, [running]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(clock)).catch(() => {});
  }, [clock, loaded]);

  const side = (p: Player) => {
    const on = running === p;
    const color = p === 'me' ? C.me : C.opp;
    return (
      <View style={[styles.row, { gap: 4, opacity: on ? 1 : 0.6 }]}>
        <Text style={[styles.muted, { color, fontWeight: '800' }]}>{labels[p]}</Text>
        <Text style={{ color: on ? C.text : C.muted, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{formatClock(clock[p])}</Text>
      </View>
    );
  };

  return (
    <View style={[styles.row, { gap: 12, marginTop: 4 }]}>
      <Text style={styles.muted}>⏱</Text>
      {side('me')}
      {side('opp')}
      <View style={{ flex: 1 }} />
      <Pressable onPress={() => setClock((c) => ({ ...c, paused: !c.paused }))} hitSlop={8}>
        <Text style={[styles.muted, { color: clock.paused ? C.gold : C.muted, fontWeight: '700' }]}>
          {clock.paused ? t('▶ Resume') : t('⏸ Pause')}
        </Text>
      </Pressable>
    </View>
  );
}
