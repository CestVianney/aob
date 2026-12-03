import { Link } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { confirm } from '../../ui/confirm';
import { groupByFaction, matchesQuery } from '../../data/group';
import { SPEARHEADS, spearheadById, unitById } from '../../data/spearheads';
import { PHASE_LABELS, type Ability, type Spearhead } from '../../data/types';
import {
  alertsForStep,
  hasReinforcements,
  isOnBattlefield,
  maxDamage,
  modelsLeft,
  passivesFor,
  startsInReserve,
  unitHealth,
  upcomingAlerts,
  type Upcoming,
} from '../../game/alerts';
import { useHistory } from '../../game/history';
import { usePrefs } from '../../game/prefs';
import { reinforcedThisTurn, totalScore, useGame, usedScope, type GameState } from '../../game/state';
import { ROUNDS, roundSteps, STEP_HINTS, type Player } from '../../game/timeline';
import { SpearheadThumb, UnitThumb } from '../../ui/art';
import { OpponentPanel, OpponentPicker, type OppPick } from '../../ui/opponent';
import { TacticsCard, TurnScoring } from '../../ui/tactics';
import { ChessClock } from '../../ui/clock';
import { ObjectivesCard } from '../../ui/objectives';
import { TwistCard } from '../../ui/twist';
import { FirstPlayerHint, RuleReminders } from '../../ui/reminders';
import { ShareBtn } from '../../ui/shareButton';
import { AbilityView, Btn, Card, SectionTitle, styles, timingLabel } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t, tn } from '../../i18n';

export default function GameScreen() {
  const { game, loaded } = useGame();
  if (!loaded) return null;
  return game ? <Tracker game={game} /> : <Setup />;
}

/* ---------- Setup ---------- */

function Setup() {
  const { dispatch, undo, canUndo } = useGame();
  const { prefs, setPrefs, toggleFavorite } = usePrefs();
  const [shId, setShId] = useState<string>();
  const sh = shId ? spearheadById(shId) : undefined;
  const [regimentId, setRegimentId] = useState<string>();
  const [enhancementId, setEnhancementId] = useState<string>();
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [opp, setOpp] = useState<OppPick>();

  const matching = SPEARHEADS.filter((s) => matchesQuery(s, query));
  const favs = matching.filter((s) => prefs.favorites.includes(s.id));
  // "Only mine" hides the rest unless searching or explicitly expanded.
  const hideOthers = prefs.onlyFavorites && prefs.favorites.length > 0 && !query.trim() && !showAll;
  const groups = hideOthers ? [] : groupByFaction(matching.filter((s) => !prefs.favorites.includes(s.id)));

  const pick = (id: string | undefined) => {
    const next = id ? spearheadById(id) : undefined;
    const last = id ? prefs.lastPicks[id] : undefined;
    setShId(id);
    setRegimentId(next?.regimentAbilities.some((a) => a.id === last?.regimentId) ? last?.regimentId : undefined);
    setEnhancementId(next?.enhancements.some((a) => a.id === last?.enhancementId) ? last?.enhancementId : undefined);
  };

  const row = (s: Spearhead) => {
    const fav = prefs.favorites.includes(s.id);
    return (
      <View key={s.id} style={[styles.listRow, { paddingVertical: 0, paddingRight: 0 }, fav && { borderColor: C.goldDim }]}>
        <Pressable onPress={() => pick(s.id)} style={({ pressed }) => [styles.row, { flex: 1, paddingVertical: 8, gap: 10 }, pressed && { opacity: 0.6 }]}>
          <SpearheadThumb id={s.id} faction={s.faction} size={34} />
          <Text style={[styles.abilityName, { flex: 1 }]}>{s.name}</Text>
          {prefs.lastPicks[s.id] ? <Text style={styles.muted}>{t('last picks')}</Text> : null}
          <Text style={{ color: C.gold, fontSize: 18 }}>›</Text>
        </Pressable>
        <Pressable onPress={() => toggleFavorite(s.id)} hitSlop={6} style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
          <Text style={{ color: fav ? C.gold : C.muted, fontSize: 20 }}>{fav ? '★' : '☆'}</Text>
        </Pressable>
      </View>
    );
  };

  const missing = !sh
    ? t('Pick your Spearhead')
    : !regimentId
      ? t('Pick a regiment ability')
      : !enhancementId
        ? t('Pick your general’s enhancement')
        : null;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Text style={[styles.abilityName, { fontSize: 20 }]}>{t('New game')}</Text>
        {canUndo ? (
          <View style={{ marginTop: 8 }}>
            <Btn small label={t('↶ Restore the game you just left')} color={C.muted} onPress={undo} />
          </View>
        ) : null}

        <SectionTitle>{t('1 · Your Spearhead')}</SectionTitle>
        {sh ? (
          <Card style={{ borderColor: C.gold, backgroundColor: C.cardAlt }}>
            <View style={[styles.row, { gap: 12 }]}>
              <SpearheadThumb id={sh.id} faction={sh.faction} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.abilityName, { color: C.gold, fontSize: 17 }]}>{sh.name}</Text>
                <Text style={styles.muted}>{sh.faction}</Text>
              </View>
              <Btn small label={t('Change')} color={C.muted} onPress={() => pick(undefined)} />
            </View>
            {sh.summary ? <Text style={styles.body}>{sh.summary}</Text> : null}
          </Card>
        ) : (
          <>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('Search a Spearhead or faction…')}
              placeholderTextColor={C.muted}
              autoCorrect={false}
              style={styles.input}
            />
            {matching.length === 0 ? <Text style={[styles.muted, { marginTop: 8 }]}>{t('No Spearhead matches “{query}”.', { query })}</Text> : null}
            {favs.length > 0 ? (
              <View>
                <Text style={[styles.factionTitle, { color: C.gold }]}>★ {t('My Spearheads')}</Text>
                {favs.map(row)}
              </View>
            ) : null}
            {hideOthers ? (
              <View style={{ marginTop: 6 }}>
                <Btn small label={t('Show all Spearheads')} color={C.muted} onPress={() => setShowAll(true)} />
              </View>
            ) : (
              groups.map((g) => (
                <View key={g.faction}>
                  <Text style={styles.factionTitle}>{g.faction}</Text>
                  {g.items.map(row)}
                </View>
              ))
            )}
            {prefs.favorites.length === 0 && !query.trim() ? (
              <Text style={[styles.muted, { marginTop: 8 }]}>{t('Tip: tap ☆ to put your armies at the top.')}</Text>
            ) : null}
          </>
        )}

        {sh && (
          <>
            <SectionTitle>{t('2 · Regiment ability')}</SectionTitle>
            {sh.regimentAbilities.map((a) => (
              <ChoiceCard key={a.id} ability={a} selected={a.id === regimentId} onPress={() => setRegimentId(a.id)} />
            ))}
            <SectionTitle>{t('3 · General’s enhancement')}</SectionTitle>
            {sh.enhancements.map((a) => (
              <ChoiceCard key={a.id} ability={a} selected={a.id === enhancementId} onPress={() => setEnhancementId(a.id)} />
            ))}
            <SectionTitle>{t('4 · Opponent (optional)')}</SectionTitle>
            <OpponentPicker value={opp} onChange={setOpp} />
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          {missing ? <Text style={[styles.muted, { textAlign: 'center', marginBottom: 6 }]}>{missing}</Text> : null}
          <Btn
            label={t('Start game')}
            disabled={!!missing}
            onPress={() => {
              if (!sh || !regimentId || !enhancementId) return;
              setPrefs({ lastPicks: { ...prefs.lastPicks, [sh.id]: { regimentId, enhancementId } } });
              dispatch({ type: 'start', spearheadId: sh.id, regimentId, enhancementId, opp });
            }}
          />
        </View>
      </View>
    </View>
  );
}

function ChoiceCard({ ability, selected, onPress }: { ability: Ability; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress}>
      <Card style={selected ? { borderColor: C.gold, borderWidth: 2, backgroundColor: C.cardAlt } : undefined}>
        <View style={styles.row}>
          <Text style={[styles.abilityName, { flex: 1 }, selected && { color: C.gold }]}>{ability.name}</Text>
          <Text style={{ color: selected ? C.gold : C.border, fontSize: 18 }}>{selected ? '●' : '○'}</Text>
        </View>
        <Text style={styles.timing}>{timingLabel(ability)}</Text>
        {ability.declare ? <Text style={styles.body}>▸ {ability.declare}</Text> : null}
        <Text style={styles.body}>{ability.effect}</Text>
      </Card>
    </Pressable>
  );
}

/* ---------- Game tracker ---------- */

function Tracker({ game }: { game: GameState }) {
  const { dispatch, undo, canUndo } = useGame();
  const { prefs } = usePrefs();
  const [showPassives, setShowPassives] = useState(false);
  const awake = prefs.keepAwake && !game.finished;
  const { saveGame } = useHistory();

  // Record finished games (again if the score is corrected afterwards: same id, updated).
  const scoreKey = JSON.stringify(game.score);
  useEffect(() => {
    if (game.finished) saveGame(game);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.finished, scoreKey]);

  useEffect(() => {
    if (!awake) return;
    // Not supported everywhere (e.g. some browsers): failing just means the screen may sleep.
    const activation = activateKeepAwakeAsync('game').then(
      () => true,
      () => false,
    );
    return () => {
      // Only release a lock we actually got; swallow sync throws and async rejections alike.
      activation
        .then((active) => (active ? deactivateKeepAwake('game') : undefined))
        .catch(() => {});
    };
  }, [awake]);

  const sh = spearheadById(game.spearheadId);
  if (!sh)
    return (
      <View style={{ padding: S.pad, gap: 12 }}>
        <Text style={styles.body}>{t('The saved game uses a Spearhead that no longer exists.')}</Text>
        <Btn label={t('Start a new game')} onPress={() => dispatch({ type: 'reset' })} />
      </View>
    );

  const first = game.firstPlayer[game.round - 1];
  const steps = roundSteps(first);
  const step = steps[game.stepIndex];
  const alerts = alertsForStep(sh, game, step);
  const passives = passivesFor(sh, game);
  const turnColor = step.active === 'me' ? C.me : step.active === 'opp' ? C.opp : C.gold;
  const turnText = t(step.active === 'me' ? 'Your turn' : step.active === 'opp' ? 'Enemy turn' : 'Start of round');
  const counters = [sh.counter, ...(sh.extraCounters ?? [])];
  const upcoming = prefs.previewNext && !game.finished ? upcomingAlerts(sh, game, steps, ROUNDS) : null;
  const unused = alerts.filter((a) => a.ability.timing.limit && !a.used);
  const unscored = step.phase === 'endOfTurn' && !!step.active && !game.turnScores[`${game.round}:${game.stepIndex}`];
  const next = () => {
    if (unscored) {
      confirm(t('No victory points scored for this turn yet. Go to the next step anyway?'), () => dispatch({ type: 'next' }));
    } else if (prefs.warnUnused && unused.length) {
      const names = unused.map((a) => `• ${a.ability.name}`).join('\n');
      confirm(t('Not used yet:\n{names}\n\nGo to the next step anyway?', { names }), () => dispatch({ type: 'next' }));
    } else dispatch({ type: 'next' });
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Pinned header: score + where we are in the round */}
      <View style={[styles.header, { borderBottomColor: turnColor }]}>
        <Scoreboard game={game} />
        <View style={[styles.row, { marginTop: 6 }]}>
          <Text style={[styles.muted, { color: turnColor, fontWeight: '800', flex: 1 }]}>
            {t('ROUND')} {game.round}/{ROUNDS} · {turnText.toUpperCase()}
          </Text>
          <Link href="/rules" asChild>
            <Pressable hitSlop={6} style={{ paddingHorizontal: 6 }} accessibilityLabel={t('Rules search')}>
              <Text style={{ fontSize: 16 }}>🔎</Text>
            </Pressable>
          </Link>
          <Btn small label={t('↶ Undo')} color={C.muted} disabled={!canUndo} onPress={undo} />
        </View>
        {prefs.showClock ? (
          <ChessClock gameId={game.startedAt} active={game.finished ? null : step.active} labels={{ me: t('ME'), opp: t('OPP') }} />
        ) : null}
        <Text style={[styles.abilityName, { fontSize: 20 }]} numberOfLines={1}>
          {game.finished ? t('Game over') : t(PHASE_LABELS[step.phase])}
        </Text>
        <StepDots
          steps={steps.length}
          index={game.stepIndex}
          first={first}
          onJump={(i) => dispatch({ type: 'goto', stepIndex: i })}
        />
      </View>

      <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 100 }}>
        {!game.finished && (STEP_HINTS[step.phase] || step.phase === 'startOfRound') ? (
          <View style={{ marginBottom: 6 }}>
            {STEP_HINTS[step.phase] ? <Text style={[styles.body, { marginTop: 0, color: C.muted }]}>{t(STEP_HINTS[step.phase] ?? '')}</Text> : null}
            {step.phase === 'startOfRound' ? (
              <View style={[styles.row, { marginTop: 8 }]}>
                <Text style={styles.body}>{t('Goes first:')}</Text>
                <Btn small label={t('Me')} color={first === 'me' ? C.me : C.muted} onPress={() => dispatch({ type: 'setFirst', player: 'me' })} />
                <Btn small label={t('Opponent')} color={first === 'opp' ? C.opp : C.muted} onPress={() => dispatch({ type: 'setFirst', player: 'opp' })} />
              </View>
            ) : null}
            {step.phase === 'startOfRound' ? <FirstPlayerHint game={game} /> : null}
          </View>
        ) : null}

        {prefs.showReminders ? <RuleReminders sh={sh} game={game} step={step} /> : null}
        {!game.finished ? <TwistCard game={game} step={step} /> : null}
        {game.finished ? <GameOver game={game} /> : null}
        {!game.finished ? <ObjectivesCard game={game} /> : null}
        {!game.finished ? <TurnScoring game={game} step={step} /> : null}
        {!game.finished ? <TacticsCard game={game} step={step} /> : null}

        {counters.some(Boolean) ? (
          <Card style={{ paddingVertical: 6 }}>
            {counters.map((c, index) => {
              if (!c) return null;
              const value = index === 0 ? game.counter : game.extraCounters[index - 1] ?? 0;
              return (
                <View key={c.label} style={[styles.row, { paddingVertical: 6 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.abilityName}>{c.label}</Text>
                    {c.hint ? <Text style={styles.muted}>{c.hint}</Text> : null}
                  </View>
                  <Btn small label="−" color={C.muted} disabled={value === 0} onPress={() => dispatch({ type: 'counter', delta: -1, index, max: c.max })} />
                  <Text style={styles.counterValue}>
                    {value}
                    {c.max ? <Text style={styles.muted}>/{c.max}</Text> : null}
                  </Text>
                  <Btn small label="+" disabled={c.max !== undefined && value >= c.max} onPress={() => dispatch({ type: 'counter', delta: 1, index, max: c.max })} />
                </View>
              );
            })}
          </Card>
        ) : null}

        {/* Alerts */}
        <SectionTitle>
          {alerts.length ? `⚡ ${tn(alerts.length, '{n} ability available now', '{n} abilities available now')}` : t('No specific abilities here')}
        </SectionTitle>
        {alerts.length > 0 && (
          <Card>
            {alerts.map((a) => (
              <AbilityView
                key={a.key}
                ability={a.ability}
                subtitle={sourceLabel(a.source, a.unitName)}
                used={a.used}
                onToggleUsed={() =>
                  dispatch({
                    type: 'toggleUsed',
                    key: a.key,
                    scope: usedScope(a.ability.timing.limit ?? ''),
                  })
                }
              />
            ))}
          </Card>
        )}

        {upcoming ? <ComingUp upcoming={upcoming} /> : null}

        {!game.finished ? <OpponentPanel game={game} step={step} /> : null}

        <Units sh={sh} game={game} />

        <Pressable onPress={() => setShowPassives((v) => !v)}>
          <SectionTitle>
            {showPassives ? '▾' : '▸'} {t('Always active')} ({passives.length})
          </SectionTitle>
        </Pressable>
        {showPassives ? (
          <Card>
            {passives.map((a) => (
              <AbilityView key={a.key} ability={a.ability} subtitle={sourceLabel(a.source, a.unitName)} />
            ))}
          </Card>
        ) : null}

        <View style={{ marginTop: 20 }}>
          <Btn label={t('Abandon / new game')} color={C.opp} onPress={() => confirm(t('Delete the current game?'), () => dispatch({ type: 'reset' }))} />
        </View>
      </ScrollView>

      {/* Timeline navigation */}
      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Btn label={t('◀ Back')} color={C.muted} onPress={() => dispatch({ type: 'prev' })} disabled={game.round === 1 && game.stepIndex === 0} />
        </View>
        <View style={{ flex: 2 }}>
          <Btn label={game.finished ? t('Finished') : t('Next step ▶')} onPress={next} disabled={game.finished} />
        </View>
      </View>
    </View>
  );
}

function GameOver({ game }: { game: GameState }) {
  const { dispatch } = useGame();
  const { records } = useHistory();
  const record = records.find((r) => r.id === game.startedAt);
  const me = totalScore(game.score.me);
  const opp = totalScore(game.score.opp);
  const [title, color] = me > opp ? [t('Victory!'), C.ok] : me < opp ? [t('Defeat'), C.opp] : [t('Draw'), C.gold];
  return (
    <Card style={{ borderColor: color, borderWidth: 2, alignItems: 'center', paddingVertical: 16 }}>
      <Text style={{ color, fontSize: 26, fontWeight: '900' }}>{title}</Text>
      <Text style={[styles.body, { fontSize: 18 }]}>
        <Text style={{ color: C.me, fontWeight: '800' }}>{me}</Text> – <Text style={{ color: C.opp, fontWeight: '800' }}>{opp}</Text>
      </Text>
      <Text style={[styles.muted, { marginTop: 4, marginBottom: 10 }]}>{t('Saved in History. Fix the score above if needed: the record follows.')}</Text>
      <View style={[styles.row, { gap: 10 }]}>
        {record ? <ShareBtn record={record} big /> : null}
        <Btn label={t('Start a new game')} onPress={() => dispatch({ type: 'reset' })} />
      </View>
    </Card>
  );
}

/** Abilities unlocking at a coming step, shown now so the player can get ready. */
function ComingUp({ upcoming }: { upcoming: Upcoming }) {
  const { step, round, immediate, alerts } = upcoming;
  const who = step.active === 'me' ? t('your turn') : step.active === 'opp' ? t('enemy turn') : t('round {n}', { n: round });
  const color = step.active === 'me' ? C.me : step.active === 'opp' ? C.opp : C.gold;
  return (
    <>
      <SectionTitle>
        ⏭ {immediate ? t('Next step') : t('Coming up')}: {t(PHASE_LABELS[step.phase])} ({who})
      </SectionTitle>
      <Card style={{ borderStyle: 'dashed', borderColor: color, paddingVertical: 6 }}>
        <Text style={[styles.muted, { marginBottom: 2 }]}>{t('Get ready now, before you act:')}</Text>
        {alerts.map((a) => (
          <View key={a.key} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: C.border }}>
            <Text style={styles.abilityName}>
              {a.ability.name}
              {sourceLabel(a.source, a.unitName) ? <Text style={styles.muted}>  · {sourceLabel(a.source, a.unitName)}</Text> : null}
            </Text>
            {a.ability.declare ? (
              <Text style={[styles.muted, { color: C.text }]} numberOfLines={2}>▸ {a.ability.declare}</Text>
            ) : (
              <Text style={styles.muted} numberOfLines={2}>{a.ability.effect}</Text>
            )}
          </View>
        ))}
      </Card>
    </>
  );
}

function sourceLabel(source: string, unitName?: string) {
  switch (source) {
    case 'trait': return t('Battle trait');
    case 'regiment': return t('Regiment ability');
    case 'enhancement': return `${t('Enhancement')} · ${unitName}`;
    default: return unitName;
  }
}

/** Round progress bar; tap a segment to jump to that step. */
function StepDots({ steps, index, first, onJump }: { steps: number; index: number; first: Player; onJump: (i: number) => void }) {
  const half = (steps - 1) / 2;
  const second: Player = first === 'me' ? 'opp' : 'me';
  const caption = (p: Player) => (p === 'me' ? t('Your turn') : t('Enemy turn'));
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: steps }, (_, i) => {
          const owner = i === 0 ? null : i <= half ? first : second;
          const color = owner === 'me' ? C.me : owner === 'opp' ? C.opp : C.gold;
          return (
            <Pressable key={i} onPress={() => onJump(i)} style={{ flex: 1, paddingVertical: 7 }} hitSlop={4}>
              <View style={{ height: i === index ? 10 : 6, marginTop: i === index ? -2 : 0, borderRadius: 3, backgroundColor: color, opacity: i === index ? 1 : i < index ? 0.45 : 0.18 }} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Text style={[styles.stepCaption, { flex: 1 }]} />
        <Text style={[styles.stepCaption, { flex: half, color: first === 'me' ? C.me : C.opp }]}>{caption(first)}</Text>
        <Text style={[styles.stepCaption, { flex: half, color: second === 'me' ? C.me : C.opp }]}>{caption(second)}</Text>
      </View>
    </View>
  );
}

function Scoreboard({ game }: { game: GameState }) {
  const { dispatch } = useGame();
  const side = (player: Player, label: string, color: string) => (
    <View style={[styles.row, { flex: 1, gap: 6 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.muted, { color, fontWeight: '800' }]}>{label}</Text>
        <Text style={{ color: C.text, fontSize: 24, fontWeight: '900', lineHeight: 28 }}>
          {totalScore(game.score[player])}
          <Text style={styles.muted}>  +{game.score[player][game.round - 1]} {t('this rd')}</Text>
        </Text>
      </View>
      <Btn small label="−" color={C.muted} onPress={() => dispatch({ type: 'score', player, delta: -1 })} />
      <Btn small label="+" color={color} onPress={() => dispatch({ type: 'score', player, delta: 1 })} />
    </View>
  );
  return (
    <View style={[styles.row, { gap: 10 }]}>
      {side('me', t('ME'), C.me)}
      <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: C.border }} />
      {side('opp', t('OPP'), C.opp)}
    </View>
  );
}

function Units({ sh, game }: { sh: Spearhead; game: GameState }) {
  const { dispatch } = useGame();
  return (
    <>
      <SectionTitle>{t('My units')}</SectionTitle>
      {sh.roster.map((entry, i) => {
        const unit = unitById(entry.unitId);
        if (!unit) return null;
        const health = unitHealth(sh, game, entry, unit);
        const max = maxDamage(health, entry.models);
        const dmg = game.damage[i] ?? 0;
        const left = modelsLeft(game, i, health, entry.models);
        const dead = dmg >= max;
        const onTable = isOnBattlefield(game, i, entry);
        const inReserve = startsInReserve(game, i, entry);
        const chosen = game.reserved.includes(i);
        const opt = sh.optionalReserve;
        // Optional reserve is picked during deployment, i.e. before the first step is passed.
        const canChoose =
          !!opt && !entry.reserve && game.round === 1 && game.stepIndex === 0 &&
          (chosen || game.reserved.length < opt.max);
        const reserveLabel = chosen && opt ? opt.label.toUpperCase() : t('IN RESERVE');
        const deadline = chosen && !onTable && opt?.deadlineRound === game.round;
        const canReinforce = dead && hasReinforcements(sh, game, entry, unit) && !game.reinforced.includes(i);
        return (
          <Card key={i} style={dead || !onTable ? { opacity: dead && !canReinforce ? 0.45 : 0.75, borderStyle: onTable ? 'solid' : 'dashed' } : undefined}>
            {inReserve ? (
              <View style={[styles.row, { marginBottom: 6 }]}>
                <Text style={[styles.muted, { flex: 1, color: onTable ? C.ok : C.warn, fontWeight: '700' }]}>
                  {onTable ? t('ARRIVED') : `${reserveLabel} – ${t('abilities hidden until it arrives')}`}
                </Text>
                {canChoose ? (
                  <Btn small label={t('Deploy normally')} color={C.muted} onPress={() => dispatch({ type: 'toggleReserved', rosterIndex: i })} />
                ) : (
                  <Btn small label={onTable ? t('Undo') : t('Arrived')} color={onTable ? C.muted : C.ok} onPress={() => dispatch({ type: 'toggleArrived', rosterIndex: i })} />
                )}
              </View>
            ) : canChoose && opt ? (
              <View style={[styles.row, { marginBottom: 6 }]}>
                <Text style={[styles.muted, { flex: 1 }]}>{t('Deployment')}</Text>
                <Btn small label={`${t('Send')}: ${opt.label.toLowerCase()}`} color={C.warn} onPress={() => dispatch({ type: 'toggleReserved', rosterIndex: i })} />
              </View>
            ) : null}
            {deadline ? (
              <Text style={[styles.verify, { marginTop: 0, marginBottom: 6 }]}>
                ⚠ {t('Destroyed if it has not arrived by the end of this battle round.')}
              </Text>
            ) : null}
            <View style={styles.row}>
              <UnitThumb unit={unit} faction={sh.faction} size={40} />
              <Link href={{ pathname: '/unit/[id]', params: { id: unit.id } }} asChild>
                <Pressable style={{ flex: 1 }}>
                  <Text style={styles.abilityName}>
                    {unit.name}
                    {entry.isGeneral ? <Text style={{ color: C.gold }}> ★</Text> : null}
                    <Text style={{ color: C.gold }}>  ›</Text>
                  </Text>
                  <Text style={styles.muted}>
                    {dead ? t('Destroyed') : t('{left}/{models} models · {wounds}/{max} wounds left', { left, models: entry.models, wounds: max - dmg, max })}
                  </Text>
                </Pressable>
              </Link>
              <Btn small label={t('Heal')} color={C.ok} disabled={dmg === 0} onPress={() => dispatch({ type: 'damage', rosterIndex: i, delta: -1, max })} />
              <Btn small label={t('−1 HP')} color={C.opp} disabled={dead} onPress={() => dispatch({ type: 'damage', rosterIndex: i, delta: 1, max })} />
            </View>
            {sh.boons && !dead && onTable && (!sh.boons.unitIds || sh.boons.unitIds.includes(entry.unitId)) ? (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.muted}>{sh.boons.title}:</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {sh.boons.options.map((o) => {
                    const on = (game.boons[i] ?? []).includes(o.id);
                    return (
                      <Btn
                        key={o.id}
                        small
                        label={on ? `✓ ${o.name}` : o.name}
                        color={on ? C.gold : C.muted}
                        onPress={() => dispatch({ type: 'toggleBoon', rosterIndex: i, boonId: o.id })}
                      />
                    );
                  })}
                </View>
              </View>
            ) : null}
            {canReinforce ? (
              <View style={{ marginTop: 8 }}>
                {reinforcedThisTurn(game) ? (
                  <Text style={styles.muted}>{t('Call for Reinforcements: already used this turn (once per turn).')}</Text>
                ) : (
                  <Btn small label={t('Call for Reinforcements (full-strength replacement)')} color={C.ok} onPress={() => dispatch({ type: 'reinforce', rosterIndex: i })} />
                )}
              </View>
            ) : game.reinforced.includes(i) ? (
              <Text style={[styles.muted, { marginTop: 4 }]}>{t('Replacement unit (reinforcements used)')}</Text>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}
