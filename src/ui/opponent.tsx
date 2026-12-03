// The opponent's Spearhead: picked at setup, then shown during the game
// (what they can use right now, and wounds on their units).
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { groupByFaction, matchesQuery, sortByFactionAndName } from '../data/group';
import { SPEARHEADS, spearheadById, unitById } from '../data/spearheads';
import {
  alertsForStep,
  hasReinforcements,
  maxDamage,
  mirrorStep,
  modelsLeft,
  opponentGame,
  passivesFor,
  unitHealth,
} from '../game/alerts';
import { reinforcedThisTurn, useGame, type GameState } from '../game/state';
import type { Step } from '../game/timeline';
import { SpearheadThumb, UnitThumb } from './art';
import { AbilityView, Btn, Card, SectionTitle, styles } from './components';
import { C } from './theme';
import { t } from '../i18n';

export interface OppPick {
  spearheadId: string;
  regimentId?: string;
  enhancementId?: string;
}

/** Optional opponent choice at setup: army, then (if known) their regiment ability and enhancement. */
export function OpponentPicker({ value, onChange }: { value?: OppPick; onChange: (v?: OppPick) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const sh = value ? spearheadById(value.spearheadId) : undefined;

  if (sh && value)
    return (
      <Card style={{ borderColor: C.opp }}>
        <View style={[styles.row, { gap: 12 }]}>
          <SpearheadThumb id={sh.id} faction={sh.faction} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.abilityName, { color: C.opp }]}>{sh.name}</Text>
            <Text style={styles.muted}>{sh.faction}</Text>
          </View>
          <Btn small label={t('Remove')} color={C.muted} onPress={() => onChange(undefined)} />
        </View>
        <Text style={[styles.muted, { marginTop: 10 }]}>{t('Their regiment ability (if you know it):')}</Text>
        <Chips
          options={sh.regimentAbilities.map((a) => ({ id: a.id, label: a.name }))}
          selected={value.regimentId}
          onSelect={(id) => onChange({ ...value, regimentId: id })}
        />
        <Text style={[styles.muted, { marginTop: 8 }]}>{t('Their enhancement (if you know it):')}</Text>
        <Chips
          options={sh.enhancements.map((a) => ({ id: a.id, label: a.name }))}
          selected={value.enhancementId}
          onSelect={(id) => onChange({ ...value, enhancementId: id })}
        />
      </Card>
    );

  if (!open)
    return (
      <View>
        <Text style={[styles.muted, { marginBottom: 6 }]}>
          {t('Optional: see what your opponent can do at each step and track wounds on their units.')}
        </Text>
        <Btn label={t('Pick the opponent’s Spearhead')} color={C.opp} onPress={() => setOpen(true)} />
      </View>
    );

  const groups = groupByFaction(sortByFactionAndName(SPEARHEADS.filter((s) => matchesQuery(s, query))));
  return (
    <View>
      <View style={[styles.row, { marginBottom: 6 }]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('Search their Spearhead…')}
          placeholderTextColor={C.muted}
          autoCorrect={false}
          style={[styles.input, { flex: 1 }]}
        />
        <Btn small label={t('Cancel')} color={C.muted} onPress={() => setOpen(false)} />
      </View>
      {groups.map((g) => (
        <View key={g.faction}>
          <Text style={styles.factionTitle}>{g.faction}</Text>
          {g.items.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => {
                onChange({ spearheadId: s.id });
                setOpen(false);
                setQuery('');
              }}
              style={({ pressed }) => [styles.listRow, { paddingVertical: 8, gap: 10 }, pressed && { opacity: 0.6 }]}
            >
              <SpearheadThumb id={s.id} faction={s.faction} size={30} />
              <Text style={[styles.abilityName, { flex: 1 }]}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

function Chips({ options, selected, onSelect }: { options: { id: string; label: string }[]; selected?: string; onSelect: (id?: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
      {options.map((o) => (
        <Btn
          key={o.id}
          small
          label={o.id === selected ? `✓ ${o.label}` : o.label}
          color={o.id === selected ? C.opp : C.muted}
          onPress={() => onSelect(o.id === selected ? undefined : o.id)}
        />
      ))}
    </View>
  );
}

const sourceText = (source: string, unitName?: string) =>
  source === 'trait' ? t('Battle trait') : source === 'regiment' ? t('Regiment ability') : source === 'enhancement' ? `${t('Enhancement')} · ${unitName}` : unitName;

/** During the game: what the opponent can use at this step, their passives, and their units. */
export function OpponentPanel({ game, step }: { game: GameState; step: Step }) {
  const { dispatch } = useGame();
  const [showAbilities, setShowAbilities] = useState(true);
  const [showPassives, setShowPassives] = useState(false);
  const [showUnits, setShowUnits] = useState(false);
  const oppGame = opponentGame(game);
  const sh = game.opp && spearheadById(game.opp.spearheadId);
  if (!oppGame || !sh || !game.opp) return null;
  const opp = game.opp;

  const alerts = alertsForStep(sh, oppGame, mirrorStep(step));
  const passives = passivesFor(sh, oppGame);
  const unknownPicks = !opp.regimentId || !opp.enhancementId;

  return (
    <View style={{ marginTop: 4 }}>
      <Pressable onPress={() => setShowAbilities((v) => !v)}>
        <SectionTitle>
          <Text style={{ color: C.opp }}>
            {showAbilities ? '▾' : '▸'} 👁 {t('Opponent can use now')} ({alerts.length})
          </Text>
        </SectionTitle>
      </Pressable>
      {showAbilities ? (
        alerts.length ? (
          <Card style={{ borderColor: C.opp }}>
            {alerts.map((a) => (
              <AbilityView key={a.key} theirs ability={a.ability} subtitle={sourceText(a.source, a.unitName)} />
            ))}
          </Card>
        ) : (
          <Text style={[styles.muted, { marginBottom: 8 }]}>{t('Nothing specific for {name} at this step.', { name: sh.name })}</Text>
        )
      ) : null}
      {unknownPicks && showAbilities ? (
        <Text style={[styles.muted, { marginBottom: 8 }]}>{t('Their regiment ability or enhancement isn’t entered, so it isn’t shown.')}</Text>
      ) : null}

      <Pressable onPress={() => setShowPassives((v) => !v)}>
        <SectionTitle>
          <Text style={{ color: C.opp }}>{showPassives ? '▾' : '▸'} {t('Opponent’s always-active')} ({passives.length})</Text>
        </SectionTitle>
      </Pressable>
      {showPassives ? (
        <Card style={{ borderColor: C.opp }}>
          {passives.map((a) => (
            <AbilityView key={a.key} theirs ability={a.ability} subtitle={sourceText(a.source, a.unitName)} />
          ))}
        </Card>
      ) : null}

      <Pressable onPress={() => setShowUnits((v) => !v)}>
        <SectionTitle>
          <Text style={{ color: C.opp }}>{showUnits ? '▾' : '▸'} {t('Opponent’s units')}</Text>
        </SectionTitle>
      </Pressable>
      {showUnits
        ? sh.roster.map((entry, i) => {
            const unit = unitById(entry.unitId);
            if (!unit) return null;
            const health = unitHealth(sh, oppGame, entry, unit);
            const max = maxDamage(health, entry.models);
            const dmg = opp.damage[i] ?? 0;
            const dead = dmg >= max;
            const canReinforce = dead && hasReinforcements(sh, oppGame, entry, unit) && !opp.reinforced.includes(i);
            return (
              <Card key={i} style={dead && !canReinforce ? { opacity: 0.45 } : undefined}>
                <View style={styles.row}>
                  <UnitThumb unit={unit} faction={sh.faction} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.abilityName}>
                      {unit.name}
                      {entry.isGeneral ? <Text style={{ color: C.opp }}> ★</Text> : null}
                    </Text>
                    <Text style={styles.muted}>
                      {dead
                        ? t('Destroyed')
                        : `${t('{left}/{models} models · {wounds}/{max} wounds', { left: modelsLeft(oppGame, i, health, entry.models), models: entry.models, wounds: max - dmg, max })} · ${t('Save')} ${unit.save}${unit.ward ? ` · ${t('Ward')} ${unit.ward}` : ''}`}
                    </Text>
                  </View>
                  <Btn small label={t('Heal')} color={C.ok} disabled={dmg === 0} onPress={() => dispatch({ type: 'oppDamage', rosterIndex: i, delta: -1, max })} />
                  <Btn small label={t('−1 HP')} color={C.opp} disabled={dead} onPress={() => dispatch({ type: 'oppDamage', rosterIndex: i, delta: 1, max })} />
                </View>
                {canReinforce ? (
                  <View style={{ marginTop: 8 }}>
                    {reinforcedThisTurn(oppGame) ? (
                      <Text style={styles.muted}>{t('They already called for reinforcements this turn (once per turn).')}</Text>
                    ) : (
                      <Btn small label={t('They called for reinforcements')} color={C.ok} onPress={() => dispatch({ type: 'oppReinforce', rosterIndex: i })} />
                    )}
                  </View>
                ) : null}
              </Card>
            );
          })
        : null}
    </View>
  );
}
