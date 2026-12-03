// Original, generated emblems (no Games Workshop artwork): a shield with a faction
// monogram for Spearheads, a round badge with a unit-type symbol for units.
import { Text, View } from 'react-native';
import type { Unit } from '../data/types';
import { C } from './theme';

/** Our own colour choice per faction (just a palette, not official livery). */
const FACTION_COLORS: Record<string, string> = {
  'Blades of Khorne': '#b3262b',
  'Cities of Sigmar': '#3c6fb0',
  'Daughters of Khaine': '#8e1f3d',
  'Disciples of Tzeentch': '#2a9fc0',
  'Flesh-eater Courts': '#9c5b3b',
  Fyreslayers: '#e06a1f',
  'Gloomspite Gitz': '#7a9a2a',
  'Hedonites of Slaanesh': '#b04fb0',
  'Helsmiths of Hashut': '#8a3b1a',
  'Idoneth Deepkin': '#2f8f9a',
  'Kharadron Overlords': '#b08a3a',
  'Khazalite Holds': '#9a7b4f',
  'Lumineth Realm-lords': '#d9d2b6',
  'Maggotkin of Nurgle': '#8a9a4a',
  Nighthaunt: '#5fb0a0',
  'Ogor Mawtribes': '#a0643a',
  'Orruk Warclans': '#4f8f3a',
  'Ossiarch Bonereapers': '#c9b98f',
  Seraphon: '#2f9f6a',
  Skaven: '#6f5f4a',
  'Slaves to Darkness': '#6a707e',
  'Sons of Behemat': '#8f7a5a',
  'Soulblight Gravelords': '#6a2f5a',
  'Stormcast Eternals': '#d4a93c',
  Sylvaneth: '#5f9f4a',
};
const FALLBACK = ['#6a707e', '#3c6fb0', '#8f7a5a', '#4f8f3a', '#8e1f3d'];

export function factionColor(faction: string) {
  if (FACTION_COLORS[faction]) return FACTION_COLORS[faction];
  const h = [...faction].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return FALLBACK[h % FALLBACK.length];
}

/** "Blades of Khorne" → "BK", "Skaven" → "SK". */
export function monogram(faction: string) {
  const words = faction.split(/[\s-]+/).filter((w) => !['of', 'the', 'to'].includes(w.toLowerCase()));
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Readable text colour on top of a hex background. */
function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? '#14161b' : '#f4f1ea';
}

/** Unit type, from its keywords; most distinctive first. */
export function unitType(unit: Pick<Unit, 'keywords'>) {
  const k = unit.keywords;
  if (k.includes('MONSTER')) return { glyph: '▲', label: 'Monster' };
  if (k.includes('WAR MACHINE')) return { glyph: '⚙', label: 'War machine' };
  if (k.includes('WIZARD')) return { glyph: '✶', label: 'Wizard' };
  if (k.includes('PRIEST')) return { glyph: '✚', label: 'Priest' };
  if (k.includes('CAVALRY')) return { glyph: '♞', label: 'Cavalry' };
  if (k.includes('HERO')) return { glyph: '♛', label: 'Hero' };
  if (k.includes('BEAST')) return { glyph: '◆', label: 'Beast' };
  return { glyph: '⚔', label: 'Infantry' };
}

export function FactionShield({ faction, size }: { faction: string; size: number }) {
  const bg = factionColor(faction);
  const ink = inkOn(bg);
  return (
    <View
      style={{
        width: size,
        height: size * 1.15,
        backgroundColor: bg,
        borderTopLeftRadius: size * 0.12,
        borderTopRightRadius: size * 0.12,
        borderBottomLeftRadius: size * 0.5,
        borderBottomRightRadius: size * 0.5,
        borderWidth: Math.max(1.5, size * 0.05),
        borderColor: 'rgba(255,255,255,0.35)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: size * 0.12,
      }}
    >
      <Text style={{ color: ink, fontSize: size * 0.38, fontWeight: '900', letterSpacing: 1 }}>{monogram(faction)}</Text>
    </View>
  );
}

export function UnitBadge({ unit, faction, size }: { unit: Pick<Unit, 'keywords'>; faction?: string; size: number }) {
  const ring = faction ? factionColor(faction) : C.gold;
  const { glyph } = unitType(unit);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: C.cardAlt,
        borderWidth: Math.max(2, size * 0.07),
        borderColor: ring,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: ring, fontSize: size * 0.45, lineHeight: size * 0.6 }}>{glyph}</Text>
    </View>
  );
}
