import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { usePrefs } from '../game/prefs';
import { LIMIT_LABELS, PHASE_LABELS, TURN_LABELS, type Ability, type Unit, type Weapon } from '../data/types';
import { C, S } from './theme';
import { t as tr } from '../i18n';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Btn({
  label,
  onPress,
  color = C.gold,
  small,
  disabled,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { borderColor: color, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 },
      ]}
    >
      <Text style={[styles.btnText, { color }, small && { fontSize: 13 }]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, color = C.muted }: { label: string; color?: string }) {
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

/** `theirs`: the ability belongs to the opponent, so "your turn" on their card is their turn for us. */
export function timingLabel(a: Ability, theirs = false) {
  const t = a.timing;
  const parts: string[] = [];
  const turn = tr(theirs ? { yours: 'Their turn', enemy: 'Your turn', any: 'Any turn' }[t.turn] : TURN_LABELS[t.turn]);
  if (t.reaction) parts.push(tr('Reaction: {what}', { what: t.reaction }));
  else if (t.phase === 'passive') parts.push(tr('Passive'));
  else parts.push(`${[t.phase, ...(t.alsoPhases ?? [])].map((p) => tr(PHASE_LABELS[p])).join(' / ')} · ${turn}`);
  if (t.limit) parts.push(tr(LIMIT_LABELS[t.limit]));
  if (t.fromRound) parts.push(tr('From round {n}', { n: t.fromRound }));
  if (t.toRound) parts.push(t.toRound === 1 ? tr('Round 1 only') : tr('Until round {n}', { n: t.toRound }));
  return parts.join(' · ');
}

const SIDE_SWAP: Record<string, string> = {
  'your opponent': 'you',
  'your opponent’s': 'your',
  your: 'their',
  yours: 'theirs',
  you: 'they',
  friendly: 'enemy',
  enemy: 'friendly',
};

/**
 * Rewrites an opponent's ability text from our point of view: their friendly units are our
 * enemies, "your" is theirs, "your opponent" is us. App tips meant for the owner are dropped.
 */
export function theirsText(text: string) {
  return text
    .replace(/\s*\(Use the [^)]*\)/g, '')
    // "your opponent gains" → "you gain"; "doesn’t" → "don’t".
    .replace(/\b([Yy])our opponent (doesn|[a-z]+?s)\b/g, (_, y: string, verb: string) =>
      `${y}ou ${verb === 'doesn' ? 'don' : verb.slice(0, -1)}`,
    )
    .replace(/\b(your opponent’s|your opponent|yours|your|you|friendly|enemy)\b/gi, (m) => {
      const out = SIDE_SWAP[m.toLowerCase()] ?? m;
      return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
    })
    .replace(/\b([Aa])n (friendly)\b/g, '$1 $2')
    .replace(/\b([Aa]) (enemy)\b/g, '$1n $2');
}

export function AbilityView({
  ability,
  subtitle,
  used,
  onToggleUsed,
  theirs,
}: {
  ability: Ability;
  subtitle?: string;
  used?: boolean;
  onToggleUsed?: () => void;
  /** Opponent's ability: turn labels are flipped to our point of view. */
  theirs?: boolean;
}) {
  const [showVerify, setShowVerify] = useState(false);
  const verify = usePrefs().prefs.showVerify ? ability.verify : undefined;
  const canUse = !!onToggleUsed && !!ability.timing.limit;
  return (
    <View style={styles.ability}>
      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1, opacity: used ? 0.45 : 1 }}>
          <Text style={[styles.abilityName, used && { textDecorationLine: 'line-through' }]}>
            {ability.name}
          </Text>
          {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
          <Text style={styles.timing}>{timingLabel(ability, theirs)}</Text>
          {verify ? (
            <Pressable onPress={() => setShowVerify((v) => !v)} hitSlop={8} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
              <Text style={[styles.muted, { color: C.warn, fontWeight: '700' }]}>⚠ {tr('To check')} {showVerify ? '▾' : '▸'}</Text>
            </Pressable>
          ) : null}
        </View>
        {canUse ? (
          <Pressable
            onPress={onToggleUsed}
            hitSlop={8}
            style={({ pressed }) => [
              styles.useBtn,
              used ? { borderColor: C.muted, backgroundColor: C.cardAlt } : { borderColor: C.gold },
              pressed && { opacity: 0.6 },
            ]}
          >
            <Text style={[styles.btnText, { color: used ? C.muted : C.gold, fontSize: 14 }]}>{used ? tr('✓ Used') : tr('Use')}</Text>
          </Pressable>
        ) : null}
      </View>
      {used ? null : (
        <>
          {ability.declare ? <Text style={styles.body}>▸ {theirs ? theirsText(ability.declare) : ability.declare}</Text> : null}
          <Text style={styles.body}>{theirs ? theirsText(ability.effect) : ability.effect}</Text>
        </>
      )}
      {verify && showVerify ? <Text style={styles.verify}>{tr('To check')}: {verify}</Text> : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function StatLine({ unit }: { unit: Unit }) {
  return (
    <View style={styles.statLine}>
      <Stat label={tr('Move')} value={unit.move} />
      <Stat label={tr('Health')} value={unit.health} />
      <Stat label={tr('Save')} value={unit.save} />
      <Stat label={tr('Control')} value={unit.control} />
      {unit.ward ? <Stat label={tr('Ward')} value={unit.ward === '?' ? '?' : unit.ward} /> : null}
    </View>
  );
}

export function WeaponTable({ weapons }: { weapons: Weapon[] }) {
  const ranged = weapons.filter((w) => w.type === 'ranged');
  const melee = weapons.filter((w) => w.type === 'melee');
  const head = (title: string, withRange: boolean) => (
    <View style={[styles.wRow, styles.wHead]}>
      <Text style={[styles.wName, styles.wHeadText]}>{title}</Text>
      {withRange && <Text style={[styles.wCell, styles.wHeadText]}>{tr('Rng')}</Text>}
      {['A', 'Hit', 'Wnd', 'Rnd', 'Dmg'].map((h) => (
        <Text key={h} style={[styles.wCell, styles.wHeadText]}>{tr(h)}</Text>
      ))}
    </View>
  );
  const row = (w: Weapon, i: number, withRange: boolean) => (
    <View key={i}>
      <View style={styles.wRow}>
        <Text style={styles.wName}>{w.name}</Text>
        {withRange && <Text style={styles.wCell}>{w.range}</Text>}
        {[w.attacks, w.hit, w.wound, w.rend, w.damage].map((v, j) => (
          <Text key={j} style={styles.wCell}>{v}</Text>
        ))}
      </View>
      {w.abilities.length > 0 && <Text style={styles.wAbil}>{w.abilities.join(' · ')}</Text>}
    </View>
  );
  return (
    <View>
      {ranged.length > 0 && (
        <>
          {head(tr('Ranged'), true)}
          {ranged.map((w, i) => row(w, i, true))}
        </>
      )}
      {melee.length > 0 && (
        <>
          {head(tr('Melee'), false)}
          {melee.map((w, i) => row(w, i, false))}
        </>
      )}
    </View>
  );
}

export const styles = StyleSheet.create({
  factionTitle: { color: C.muted, fontSize: 12, fontWeight: '800', marginTop: 10, marginBottom: 4, textTransform: 'uppercase' },
  useBtn: { borderWidth: 1.5, borderRadius: 8, minWidth: 76, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  header: { backgroundColor: C.card, paddingHorizontal: S.pad, paddingTop: 10, paddingBottom: 2, borderBottomWidth: 2 },
  stepCaption: { color: C.muted, fontSize: 10, fontWeight: '700', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.5 },
  counterValue: { color: C.gold, fontSize: 18, fontWeight: '800', minWidth: 44, textAlign: 'center' },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: S.radius, color: C.text, fontSize: 15, paddingHorizontal: 12, paddingVertical: 10 },
  listRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 8, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 6 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, padding: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border },
  card: { backgroundColor: C.card, borderRadius: S.radius, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { borderWidth: 1.5, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  btnSmall: { paddingVertical: 5, paddingHorizontal: 9 },
  btnText: { fontWeight: '700', fontSize: 15 },
  tag: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginRight: 4, marginBottom: 4 },
  tagText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  section: { color: C.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginTop: 14, marginBottom: 8 },
  ability: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border },
  abilityName: { color: C.text, fontWeight: '700', fontSize: 15 },
  timing: { color: C.gold, fontSize: 12, marginTop: 2 },
  body: { color: C.text, fontSize: 14, marginTop: 4, lineHeight: 19 },
  muted: { color: C.muted, fontSize: 12 },
  verify: { color: C.warn, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  statLine: { flexDirection: 'row', gap: 6, marginVertical: 8 },
  stat: { flex: 1, backgroundColor: C.cardAlt, borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  statValue: { color: C.text, fontSize: 20, fontWeight: '800' },
  statLabel: { color: C.muted, fontSize: 11, textTransform: 'uppercase' },
  wRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  wHead: { borderBottomWidth: 1, borderBottomColor: C.border, marginTop: 6 },
  wHeadText: { color: C.gold, fontWeight: '700', fontSize: 12 },
  wName: { flex: 1, color: C.text, fontSize: 13 },
  wCell: { width: 36, textAlign: 'center', color: C.text, fontSize: 13 },
  wAbil: { color: C.muted, fontSize: 12, marginBottom: 4 },
});
