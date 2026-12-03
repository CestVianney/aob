// Attack simulation following the core rules' attack and damage sequences (17.0, 18.0):
// unmodified 1s always fail; hit/wound modifiers capped at ±1; positive save modifiers
// capped at +1 (Rend is not capped); random Attacks rolled per model, random Damage per
// attack; one Crit ability per weapon; a ward roll per damage point.
import type { Weapon } from '../data/types';

export interface DiceExpr {
  count: number;
  sides: number;
  bonus: number;
}

/** "3", "D3", "2D6", "D3+2" → dice expression; "-" or garbage → 0. */
export function parseDice(expr: string): DiceExpr {
  const m = expr.trim().toUpperCase().match(/^(\d*)D(\d+)\s*(?:\+\s*(\d+))?$/);
  if (m) return { count: m[1] ? Number(m[1]) : 1, sides: Number(m[2]), bonus: m[3] ? Number(m[3]) : 0 };
  const n = parseInt(expr, 10);
  return { count: 0, sides: 0, bonus: Number.isFinite(n) ? n : 0 };
}

const d6 = () => 1 + Math.floor(Math.random() * 6);
function roll(e: DiceExpr) {
  let t = e.bonus;
  for (let i = 0; i < e.count; i++) t += 1 + Math.floor(Math.random() * e.sides);
  return t;
}

/** "3+" → 3; "-" → null (no characteristic). */
export const parseTarget = (s: string | undefined): number | null => {
  const n = parseInt(s ?? '', 10);
  return Number.isFinite(n) ? n : null;
};

export type CritEffect = 'none' | 'mortal' | 'twoHits' | 'autoWound';

export function weaponCrit(w: Weapon): CritEffect {
  const a = w.abilities.join(' ');
  if (/Crit \(Mortal\)/i.test(a)) return 'mortal';
  if (/Crit \(2 Hits\)/i.test(a)) return 'twoHits';
  if (/Crit \(Auto-wound\)/i.test(a)) return 'autoWound';
  return 'none';
}

export const hasCharge = (w: Weapon) => w.abilities.some((a) => /Charge \(\+1 Damage\)/i.test(a));
export const antiAbilities = (w: Weapon) => w.abilities.filter((a) => /^Anti-/i.test(a));

export interface AttackInput {
  attacks: string;
  models: number;
  hit: number;
  wound: number;
  rend: number;
  damage: string;
  crit: CritEffect;
  hitMod: number;
  woundMod: number;
  /** Target's save (null = no save). */
  save: number | null;
  /** Positive modifiers to the target's save rolls (capped at +1). */
  saveMod: number;
  ward: number | null;
  /** Damage needed to destroy the target (null = don't compute kill chance). */
  targetWounds: number | null;
}

export interface AttackResult {
  mean: number;
  /** P(damage >= n) for n = 1..maxShown. */
  atLeast: number[];
  killChance: number | null;
}

const cap = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function oneVolley(i: AttackInput, attacks: DiceExpr, damage: DiceExpr): number {
  const hitMod = cap(i.hitMod, -1, 1);
  const woundMod = cap(i.woundMod, -1, 1);
  const saveMod = Math.min(1, i.saveMod);
  let pool = 0;
  const inflict = () => {
    pool += Math.max(0, roll(damage));
  };
  const resolveWound = (autoWound: boolean) => {
    if (!autoWound) {
      const w = d6();
      if (w === 1 || w + woundMod < i.wound) return;
    }
    if (i.save !== null) {
      const s = d6();
      if (s !== 1 && s - i.rend + saveMod >= i.save) return;
    }
    inflict();
  };
  let total = 0;
  for (let m = 0; m < i.models; m++) total += Math.max(0, roll(attacks));
  for (let a = 0; a < total; a++) {
    const h = d6();
    if (h === 1 || h + hitMod < i.hit) continue;
    const crit = h === 6;
    if (crit && i.crit === 'mortal') inflict(); // mortal damage: no wound or save roll
    else if (crit && i.crit === 'twoHits') {
      resolveWound(false);
      resolveWound(false);
    } else resolveWound(crit && i.crit === 'autoWound');
  }
  // Damage sequence: one ward roll per damage point.
  if (i.ward !== null) {
    let kept = 0;
    for (let p = 0; p < pool; p++) if (d6() < i.ward) kept++;
    pool = kept;
  }
  // Damage beyond what destroys the unit has no effect.
  return i.targetWounds !== null ? Math.min(pool, i.targetWounds) : pool;
}

export function simulate(input: AttackInput, runs = 20000, maxShown = 12): AttackResult {
  const attacks = parseDice(input.attacks);
  const damage = parseDice(input.damage);
  const counts = new Array<number>(maxShown + 1).fill(0);
  let sum = 0;
  let kills = 0;
  for (let r = 0; r < runs; r++) {
    const d = oneVolley(input, attacks, damage);
    sum += d;
    counts[Math.min(d, maxShown)]++;
    if (input.targetWounds !== null && d >= input.targetWounds) kills++;
  }
  const atLeast: number[] = [];
  let tail = 0;
  for (let n = maxShown; n >= 1; n--) {
    tail += counts[n];
    atLeast[n - 1] = tail / runs;
  }
  return { mean: sum / runs, atLeast, killChance: input.targetWounds !== null ? kills / runs : null };
}
