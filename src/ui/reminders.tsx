// Rule reminders shown on the game screen when the game state triggers them.
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { Spearhead } from '../data/types';
import { drawCheck, ruleReminders } from '../game/reminders';
import type { GameState } from '../game/state';
import type { Player, Step } from '../game/timeline';
import { Card, styles } from './components';
import { C } from './theme';
import { t } from '../i18n';

export function RuleReminders({ sh, game, step }: { sh: Spearhead; game: GameState; step: Step }) {
  const list = ruleReminders(sh, game, step);
  if (!list.length) return null;
  const warn = list.some((r) => r.tone === 'warn');
  return (
    <Card style={{ borderColor: warn ? C.warn : C.border, paddingVertical: 4 }}>
      {list.map((r, i) => (
        <View key={r.id} style={[styles.row, { paddingVertical: 6, gap: 8, alignItems: 'flex-start' }, i > 0 && { borderTopWidth: 1, borderTopColor: C.border }]}>
          <Text style={{ fontSize: 15, width: 20, color: r.tone === 'warn' ? C.warn : C.gold }}>{r.tone === 'warn' ? '⚠' : '📜'}</Text>
          <Text style={[styles.body, { marginTop: 0, flex: 1 }]}>{r.text}</Text>
          {r.rule ? (
            <Link href={{ pathname: '/rules', params: { q: r.rule } }} asChild>
              <Pressable hitSlop={6} accessibilityLabel={t('Open the rule')}>
                <Text style={[styles.muted, { color: C.gold }]}>{t('Rule')} ›</Text>
              </Pressable>
            </Link>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

/** Under the "Goes first" buttons: what going first costs each player this round. */
export function FirstPlayerHint({ game }: { game: GameState }) {
  if (game.round === 1) return null;
  const lines = (['me', 'opp'] as Player[]).flatMap((p) => {
    const d = drawCheck(game, p, p);
    if (!d.doubleTurn) return [];
    const text =
      p === 'me'
        ? d.allowed
          ? t('If you go first: double turn, but as underdog by {n} VP you still draw cards.', { n: d.behind })
          : t('If you go first: double turn, so you draw no battle tactic cards this round.')
        : d.allowed
          ? t('If your opponent goes first: double turn, but as underdog by {n} VP they still draw cards.', { n: d.behind })
          : t('If your opponent goes first: double turn, so they draw no battle tactic cards this round.');
    return [{ p, text, allowed: d.allowed }];
  });
  if (!lines.length) return null;
  return (
    <View style={{ marginTop: 4 }}>
      {lines.map((l) => (
        <Text key={l.p} style={[styles.muted, { color: l.allowed ? C.muted : C.warn, marginTop: 2 }]}>
          {l.text}
        </Text>
      ))}
    </View>
  );
}
