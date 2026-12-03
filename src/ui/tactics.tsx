// Battle tactic cards and end-of-turn scoring, following the Spearhead rules
// (core rules, Spearhead section): hand of 3, each card is EITHER scored as a
// battle tactic at the end of your turn OR played as a command.
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePrefs } from '../game/prefs';
import { drawCheck } from '../game/reminders';
import { MAX_TACTIC_HAND, objectiveChecks, objectiveCounts, useGame, type GameState } from '../game/state';
import type { Player, Step } from '../game/timeline';
import { Btn, Card, styles } from './components';
import { C } from './theme';
import { t, tn } from '../i18n';

/** Double turn (seizing the initiative): no cards this round, unless underdog by 5+ VP. */
export function drawRule(game: GameState): { allowed: boolean; reason?: string } {
  const d = drawCheck(game, 'me');
  if (!d.doubleTurn) return { allowed: true };
  if (d.allowed) return { allowed: true, reason: t('You seized the initiative, but you’re the underdog by {n} VP: you still draw.', { n: d.behind }) };
  return { allowed: false, reason: t('You seized the initiative: you don’t draw battle tactic cards this round.') };
}

function Slots({ n }: { n: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: MAX_TACTIC_HAND }, (_, i) => (
        <View
          key={i}
          style={{
            width: 18,
            height: 26,
            borderRadius: 3,
            borderWidth: 1.5,
            borderColor: i < n ? C.gold : C.border,
            backgroundColor: i < n ? C.goldDim : 'transparent',
          }}
        />
      ))}
    </View>
  );
}

/** My hand of battle tactic cards, with draw/discard at the start of each round. */
export function TacticsCard({ game, step }: { game: GameState; step: Step }) {
  const { dispatch } = useGame();
  const startOfRound = step.phase === 'startOfRound';
  const needsDraw = startOfRound && game.round > 1 && !game.drawnRounds.includes(game.round);
  const rule = drawRule(game);
  // The rule reminders card already explains a double turn.
  const { prefs } = usePrefs();
  return (
    <Card style={{ paddingVertical: 8 }}>
      <View style={[styles.row, { gap: 10 }]}>
        <Slots n={game.tacticHand} />
        <View style={{ flex: 1 }}>
          <Text style={styles.abilityName}>{t('Battle tactics · {n} in hand', { n: game.tacticHand })}</Text>
          <Text style={styles.muted}>{t('Score it at the end of your turn, or play its command, not both.')}</Text>
        </View>
        <Btn small label={t('Play command')} color={C.me} disabled={game.tacticHand === 0} onPress={() => dispatch({ type: 'useCommand' })} />
      </View>
      {needsDraw ? (
        <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border }}>
          <Text style={[styles.body, { marginTop: 0 }]}>
            {t('New round: discard any cards you don’t want, then draw back up to {n}.', { n: MAX_TACTIC_HAND })}
          </Text>
          {rule.reason && !prefs.showReminders ? (
            <Text style={[styles.muted, { color: rule.allowed ? C.ok : C.warn, marginTop: 4 }]}>{rule.reason}</Text>
          ) : null}
          <View style={[styles.row, { marginTop: 8, flexWrap: 'wrap' }]}>
            <Btn small label={t('Discard 1')} color={C.muted} disabled={game.tacticHand === 0} onPress={() => dispatch({ type: 'discardTactic' })} />
            <Btn
              small
              label={rule.allowed ? t('Draw up to {n}', { n: MAX_TACTIC_HAND }) : t('No draw this round')}
              color={rule.allowed ? C.gold : C.muted}
              disabled={!rule.allowed}
              onPress={() => dispatch({ type: 'drawTactics' })}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function Check({ on, label, onPress, disabled }: { on: boolean; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.row, { paddingVertical: 7, opacity: disabled ? 0.35 : 1 }]} hitSlop={4}>
      <Text style={{ color: on ? C.gold : C.muted, fontSize: 20, width: 24 }}>{on ? '☑' : '☐'}</Text>
      <Text style={[styles.body, { marginTop: 0, flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

/** End-of-turn victory points for the active player: 3 objective checks + battle tactics. */
export function TurnScoring({ game, step }: { game: GameState; step: Step }) {
  const player = step.active;
  if (step.phase !== 'endOfTurn' || !player) return null;
  const key = `${game.round}:${game.stepIndex}`;
  return <TurnScoringInner key={key} scoreKey={key} game={game} player={player} />;
}

function TurnScoringInner({ scoreKey, game, player }: { scoreKey: string; game: GameState; player: Player }) {
  const { dispatch } = useGame();
  // Pre-filled from the objectives tracker; still editable by hand.
  const counts = objectiveCounts(game);
  const mineHeld = counts[player];
  const theirsHeld = counts[player === 'me' ? 'opp' : 'me'];
  const auto = objectiveChecks(mineHeld, theirsHeld);
  const [one, setOne] = useState(auto.one);
  const [two, setTwo] = useState(auto.two);
  const [more, setMore] = useState(auto.more);
  const [tactics, setTactics] = useState(0);
  useEffect(() => {
    const c = objectiveChecks(mineHeld, theirsHeld);
    setOne(c.one);
    setTwo(c.two);
    setMore(c.more);
  }, [mineHeld, theirsHeld]);
  const done = game.turnScores[scoreKey];
  const mine = player === 'me';
  const color = mine ? C.me : C.opp;
  const maxTactics = mine ? game.tacticHand : MAX_TACTIC_HAND;
  const points = (one ? 1 : 0) + (two ? 1 : 0) + (more ? 1 : 0) + tactics;

  if (done)
    return (
      <Card style={{ borderColor: color, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={[styles.body, { marginTop: 0, flex: 1 }]}>
          {t(mine ? '✓ +{n} VP scored for you this turn' : '✓ +{n} VP scored for your opponent this turn', { n: done.points })}
          {done.tactics ? ` (${tn(done.tactics, 'incl. {n} battle tactic', 'incl. {n} battle tactics')})` : ''}.
        </Text>
        <Btn small label={t('Undo')} color={C.muted} onPress={() => dispatch({ type: 'undoTurnScore', key: scoreKey })} />
      </Card>
    );

  return (
    <Card style={{ borderColor: color, borderWidth: 2 }}>
      <Text style={[styles.abilityName, { color }]}>🏆 {mine ? t('Score your turn') : t('Score your opponent’s turn')}</Text>
      <Text style={styles.muted}>
        {t(mine ? 'From the objectives: you hold {a}, they hold {b}.' : 'From the objectives: they hold {a}, you hold {b}.', { a: mineHeld, b: theirsHeld })}
      </Text>
      <Check on={one} label={t('Controls at least 1 objective')} onPress={() => { setOne(!one); if (one) { setTwo(false); setMore(false); } }} />
      <Check on={two} label={t('Controls 2 or more objectives')} onPress={() => { setTwo(!two); if (!two) setOne(true); }} />
      <Check on={more} label={t('Controls more objectives than the other player')} disabled={!one} onPress={() => setMore(!more)} />
      <View style={[styles.row, { paddingVertical: 6 }]}>
        <Text style={[styles.body, { marginTop: 0, flex: 1 }]}>
          {t('Battle tactics completed')}{mine ? ` (${t('{n} in hand', { n: game.tacticHand })})` : ''}
        </Text>
        <Btn small label="−" color={C.muted} disabled={tactics === 0} onPress={() => setTactics(tactics - 1)} />
        <Text style={styles.counterValue}>{tactics}</Text>
        <Btn small label="+" disabled={tactics >= maxTactics} onPress={() => setTactics(tactics + 1)} />
      </View>
      <View style={{ marginTop: 6 }}>
        <Btn
          label={t('Add {n} VP to {who}', { n: points, who: mine ? t('ME') : t('OPP') })}
          color={color}
          onPress={() => dispatch({ type: 'scoreTurn', key: scoreKey, score: { player, points, tactics } })}
        />
      </View>
    </Card>
  );
}
