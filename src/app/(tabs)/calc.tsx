import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { spearheadById, unitById, UNITS } from '../../data/spearheads';
import type { Unit } from '../../data/types';
import { maxDamage, modelsLeft, opponentGame, unitHealth } from '../../game/alerts';
import { antiAbilities, hasCharge, parseDice, parseTarget, simulate, weaponCrit, type DiceExpr } from '../../game/dice';
import { useGame } from '../../game/state';
import { UnitThumb } from '../../ui/art';
import { Btn, Card, SectionTitle, styles } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t } from '../../i18n';

const fmt = (e: DiceExpr) =>
  e.count ? `${e.count > 1 ? e.count : ''}D${e.sides}${e.bonus ? `+${e.bonus}` : ''}` : String(e.bonus);

function Segmented<T extends string | number | null>({
  options,
  value,
  onChange,
  color = C.gold,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
  color?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map((o) => (
        <Btn key={String(o.value)} small label={o.label} color={o.value === value ? color : C.muted} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={[styles.muted, { marginBottom: 4 }]}>{label}</Text>
      {children}
    </View>
  );
}

export default function CalcScreen() {
  const { game, dispatch } = useGame();
  const sh = game ? spearheadById(game.spearheadId) : undefined;
  const oppSh = game?.opp ? spearheadById(game.opp.spearheadId) : undefined;
  const oppGame = game ? opponentGame(game) : null;

  const [unitId, setUnitId] = useState<string>();
  /** Roster entry picked from my army (several entries can share a warscroll). */
  const [rosterIdx, setRosterIdx] = useState<number>();
  const [weaponIdx, setWeaponIdx] = useState(0);
  const [models, setModels] = useState(1);
  const [query, setQuery] = useState('');
  const [save, setSave] = useState<number | null>(4);
  const [ward, setWard] = useState<number | null>(null);
  const [wounds, setWounds] = useState<number | null>(null);
  /** Roster target picked: "opp:2" or "me:1" (cleared when values are edited by hand). */
  const [targetLabel, setTargetLabel] = useState<string>();
  /** Damage actually rolled at the table, to apply to the picked target. */
  const [dealt, setDealt] = useState(0);
  const [applied, setApplied] = useState<string>();
  const [hitMod, setHitMod] = useState(0);
  const [woundMod, setWoundMod] = useState(0);
  const [saveMod, setSaveMod] = useState(0);
  const [charged, setCharged] = useState(false);
  const [antiOn, setAntiOn] = useState(false);

  const unit = unitId ? unitById(unitId) : undefined;
  const weapon = unit?.weapons[weaponIdx];

  const pickAttacker = (u: Unit, n: number, idx?: number) => {
    setUnitId(u.id);
    setRosterIdx(idx);
    setWeaponIdx(0);
    setModels(Math.max(1, n));
    setCharged(false);
    setAntiOn(false);
    setQuery('');
  };

  const input = weapon && {
    attacks: weapon.attacks,
    models,
    hit: parseTarget(weapon.hit) ?? 7,
    wound: parseTarget(weapon.wound) ?? 7,
    rend: (parseInt(weapon.rend, 10) || 0) + (antiOn ? antiAbilities(weapon).length : 0),
    damage: (() => {
      const d = parseDice(weapon.damage);
      return fmt(charged && hasCharge(weapon) ? { ...d, bonus: d.bonus + 1 } : d);
    })(),
    crit: weaponCrit(weapon),
    hitMod,
    woundMod,
    save,
    saveMod,
    ward,
    targetWounds: wounds,
  };
  const key = JSON.stringify(input);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => (input ? simulate(input) : null), [key]);

  // The picked roster target, with its current wounds.
  const target = (() => {
    if (!game || !targetLabel) return null;
    const [side, idx] = targetLabel.split(':');
    const i = Number(idx);
    const army = side === 'opp' ? oppSh : sh;
    const g = side === 'opp' ? oppGame : game;
    const entry = army?.roster[i];
    const u = entry && unitById(entry.unitId);
    if (!army || !g || !entry || !u) return null;
    const max = maxDamage(unitHealth(army, g, entry, u), entry.models);
    const taken = side === 'opp' ? game.opp?.damage[i] ?? 0 : game.damage[i] ?? 0;
    return { side: side as 'opp' | 'me', index: i, name: u.name, max, remaining: max - taken };
  })();

  useEffect(() => {
    setDealt(result ? Math.round(result.mean) : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, targetLabel]);

  const pickTarget = (u: Unit, label: string, remaining: number) => {
    setSave(parseTarget(u.save));
    setWard(parseTarget(u.ward));
    setWounds(remaining);
    setTargetLabel(label);
    setApplied(undefined);
  };

  const applyDamage = () => {
    if (!target || dealt <= 0) return;
    dispatch({ type: target.side === 'opp' ? 'oppDamage' : 'damage', rosterIndex: target.index, delta: dealt, max: target.max });
    const left = target.remaining - dealt;
    setApplied(left <= 0 ? t('{name} is destroyed.', { name: target.name }) : t('{n} damage applied to {name}: {left} wounds left.', { n: dealt, name: target.name, left }));
    if (left <= 0) {
      setTargetLabel(undefined);
      setWounds(null);
    } else setWounds(left);
  };

  const search = query.trim().toLowerCase();
  const found = search ? UNITS.filter((u) => u.name.toLowerCase().includes(search)).slice(0, 8) : [];

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <SectionTitle>{t('1 · Attacker')}</SectionTitle>
      {sh && game ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {sh.roster.map((entry, i) => {
            const u = unitById(entry.unitId);
            if (!u) return null;
            const left = modelsLeft(game, i, unitHealth(sh, game, entry, u), entry.models);
            return (
              <Btn key={i} small label={`${u.name} (${left})`} color={rosterIdx === i ? C.me : C.muted} onPress={() => pickAttacker(u, left, i)} />
            );
          })}
        </View>
      ) : null}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={sh ? t('Or search any unit…') : t('Search a unit…')}
        placeholderTextColor={C.muted}
        autoCorrect={false}
        style={styles.input}
      />
      {found.map((u) => (
        <Pressable key={u.id} onPress={() => pickAttacker(u, 1)} style={({ pressed }) => [styles.listRow, { marginTop: 6, gap: 10 }, pressed && { opacity: 0.6 }]}>
          <UnitThumb unit={u} size={28} />
          <Text style={[styles.abilityName, { flex: 1 }]}>{u.name}</Text>
        </Pressable>
      ))}

      {unit ? (
        <Card style={{ marginTop: 10 }}>
          <Text style={styles.abilityName}>{unit.name}</Text>
          <Row label={t('Weapon')}>
            <Segmented
              options={unit.weapons.map((w, i) => ({ label: `${w.name}${w.type === 'ranged' ? ` (${t('ranged')})` : ''}`, value: i }))}
              value={weaponIdx}
              onChange={(v) => setWeaponIdx(v)}
              color={C.me}
            />
          </Row>
          {weapon ? (
            <Text style={[styles.muted, { marginBottom: 8 }]}>
              A {weapon.attacks} · {t('Hit')} {weapon.hit} · {t('Wound')} {weapon.wound} · {t('Rend')} {weapon.rend} · {t('Dmg')} {weapon.damage}
              {weapon.abilities.length ? ` · ${weapon.abilities.join(', ')}` : ''}
            </Text>
          ) : null}
          <View style={[styles.row, { marginBottom: 6 }]}>
            <Text style={[styles.body, { flex: 1, marginTop: 0 }]}>{t('Models attacking')}</Text>
            <Btn small label="−" color={C.muted} disabled={models <= 1} onPress={() => setModels(models - 1)} />
            <Text style={styles.counterValue}>{models}</Text>
            <Btn small label="+" onPress={() => setModels(models + 1)} />
          </View>
          {weapon && hasCharge(weapon) ? (
            <Btn small label={charged ? t('✓ Charged this turn (+1 Damage)') : t('Charged this turn?')} color={charged ? C.gold : C.muted} onPress={() => setCharged(!charged)} />
          ) : null}
          {weapon && antiAbilities(weapon).length ? (
            <View style={{ marginTop: 6 }}>
              <Btn
                small
                label={antiOn ? t('✓ {what} applies', { what: antiAbilities(weapon).join(' + ') }) : t('Target matches {what}?', { what: antiAbilities(weapon).join(' / ') })}
                color={antiOn ? C.gold : C.muted}
                onPress={() => setAntiOn(!antiOn)}
              />
            </View>
          ) : null}
        </Card>
      ) : null}

      <SectionTitle>{t('2 · Target')}</SectionTitle>
      {oppSh && oppGame && game?.opp ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <Text style={[styles.muted, { width: '100%' }]}>{t('Opponent’s units')}</Text>
          {oppSh.roster.map((entry, i) => {
            const u = unitById(entry.unitId);
            if (!u) return null;
            const max = maxDamage(unitHealth(oppSh, oppGame, entry, u), entry.models);
            const remaining = max - (game.opp?.damage[i] ?? 0);
            if (remaining <= 0) return null;
            return (
              <Btn
                key={i}
                small
                label={`${u.name} (${remaining} ${t('wd')})`}
                color={targetLabel === `opp:${i}` ? C.opp : C.muted}
                onPress={() => pickTarget(u, `opp:${i}`, remaining)}
              />
            );
          })}
        </View>
      ) : null}
      {sh && game ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <Text style={[styles.muted, { width: '100%' }]}>{t('My units (when they are attacked)')}</Text>
          {sh.roster.map((entry, i) => {
            const u = unitById(entry.unitId);
            if (!u) return null;
            const max = maxDamage(unitHealth(sh, game, entry, u), entry.models);
            const remaining = max - (game.damage[i] ?? 0);
            if (remaining <= 0) return null;
            return (
              <Btn
                key={i}
                small
                label={`${u.name} (${remaining} ${t('wd')})`}
                color={targetLabel === `me:${i}` ? C.me : C.muted}
                onPress={() => pickTarget(u, `me:${i}`, remaining)}
              />
            );
          })}
        </View>
      ) : null}
      <Card>
        <Row label={t('Save')}>
          <Segmented
            options={[2, 3, 4, 5, 6].map((n) => ({ label: `${n}+`, value: n as number | null })).concat([{ label: t('None'), value: null }])}
            value={save}
            onChange={(v) => { setSave(v); setTargetLabel(undefined); }}
            color={C.opp}
          />
        </Row>
        <Row label={t('Ward')}>
          <Segmented
            options={[{ label: t('None'), value: null as number | null }, ...[6, 5, 4].map((n) => ({ label: `${n}+`, value: n as number | null }))]}
            value={ward}
            onChange={(v) => { setWard(v); setTargetLabel(undefined); }}
            color={C.opp}
          />
        </Row>
        <View style={styles.row}>
          <Text style={[styles.body, { flex: 1, marginTop: 0 }]}>{t('Wounds to destroy it')}</Text>
          <Btn small label="−" color={C.muted} disabled={!wounds} onPress={() => { setWounds(wounds && wounds > 1 ? wounds - 1 : null); setTargetLabel(undefined); }} />
          <Text style={styles.counterValue}>{wounds ?? '–'}</Text>
          <Btn small label="+" onPress={() => { setWounds((wounds ?? 0) + 1); setTargetLabel(undefined); }} />
        </View>
      </Card>

      <SectionTitle>{t('3 · Modifiers')}</SectionTitle>
      <Card>
        <Row label={t('To hit (Cover is −1)')}>
          <Segmented options={[-1, 0, 1].map((n) => ({ label: n > 0 ? `+${n}` : String(n), value: n }))} value={hitMod} onChange={setHitMod} />
        </Row>
        <Row label={t('To wound')}>
          <Segmented options={[-1, 0, 1].map((n) => ({ label: n > 0 ? `+${n}` : String(n), value: n }))} value={woundMod} onChange={setWoundMod} />
        </Row>
        <Row label={t('Target’s save bonus')}>
          <Segmented options={[0, 1].map((n) => ({ label: n ? '+1' : '0', value: n }))} value={saveMod} onChange={setSaveMod} />
        </Row>
      </Card>

      {result && weapon ? (
        <Card style={{ borderColor: C.gold, borderWidth: 2 }}>
          <Text style={[styles.muted, { textAlign: 'center' }]}>{t('Expected damage')}</Text>
          <Text style={{ color: C.gold, fontSize: 40, fontWeight: '900', textAlign: 'center' }}>{result.mean.toFixed(1)}</Text>
          {result.killChance !== null ? (
            <Text style={[styles.body, { textAlign: 'center', fontSize: 16 }]}>
              <Text style={{ fontWeight: '800', color: result.killChance >= 0.5 ? C.ok : C.opp }}>{Math.round(result.killChance * 100)}%</Text> {t('chance to destroy it')}
            </Text>
          ) : (
            <Text style={[styles.muted, { textAlign: 'center' }]}>{t('Set “wounds to destroy it” to get the kill chance.')}</Text>
          )}
          <View style={{ marginTop: 12, gap: 3 }}>
            {result.atLeast.slice(0, Math.max(1, Math.min(wounds ?? 8, 12))).map((p, i) => (
              <View key={i} style={[styles.row, { gap: 6 }]}>
                <Text style={[styles.muted, { width: 52 }]}>≥ {i + 1} {t('dmg')}</Text>
                <View style={{ flex: 1, height: 10, backgroundColor: C.cardAlt, borderRadius: 5, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.round(p * 100)}%`, height: '100%', backgroundColor: C.goldDim }} />
                </View>
                <Text style={[styles.muted, { width: 36, textAlign: 'right' }]}>{Math.round(p * 100)}%</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.muted, { marginTop: 10 }]}>
            {t('Simulated with 20,000 rolls using the core rules. Other abilities (re-rolls, special effects) aren’t included.')}
          </Text>
        </Card>
      ) : null}

      {result && weapon && target ? (
        <Card style={{ borderColor: target.side === 'opp' ? C.opp : C.me }}>
          <Text style={styles.abilityName}>{t('Apply the damage you rolled')}</Text>
          <Text style={styles.muted}>{t('{name}: {n} wounds left', { name: target.name, n: target.remaining })}</Text>
          <View style={[styles.row, { marginTop: 8 }]}>
            <Text style={[styles.body, { flex: 1, marginTop: 0 }]}>{t('Damage dealt')}</Text>
            <Btn small label="−" color={C.muted} disabled={dealt <= 0} onPress={() => setDealt(dealt - 1)} />
            <Text style={styles.counterValue}>{dealt}</Text>
            <Btn small label="+" disabled={dealt >= target.remaining} onPress={() => setDealt(dealt + 1)} />
          </View>
          <View style={{ marginTop: 8 }}>
            <Btn
              label={t('Apply {n} damage to {name}', { n: Math.min(dealt, target.remaining), name: target.name })}
              color={target.side === 'opp' ? C.opp : C.me}
              disabled={dealt <= 0}
              onPress={applyDamage}
            />
          </View>
        </Card>
      ) : null}
      {applied ? <Text style={[styles.body, { color: C.ok, marginBottom: 8 }]}>✓ {applied}</Text> : null}
      {result && weapon ? null : (
        <Text style={styles.muted}>{t('Pick an attacker to see the result.')}</Text>
      )}
    </ScrollView>
  );
}
