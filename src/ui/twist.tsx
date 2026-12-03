// The twist card drawn for the round (the underdog is shown by the rule reminders).
// Twist card texts are on the physical deck, so the player types the name (and a note).
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { usePrefs } from '../game/prefs';
import { useGame, type GameState } from '../game/state';
import type { Step } from '../game/timeline';
import { Btn, Card, styles } from './components';
import { C } from './theme';
import { t } from '../i18n';

export function TwistCard({ game, step }: { game: GameState; step: Step }) {
  const twist = game.twists[game.round];
  const [editing, setEditing] = useState(false);
  if (step.phase === 'startOfRound' || editing)
    return <TwistEditor key={game.round} game={game} onDone={editing ? () => setEditing(false) : undefined} />;
  if (!twist) return null;
  return (
    <Card style={{ borderColor: C.gold, paddingVertical: 8 }}>
      <View style={styles.row}>
        <Text style={[styles.abilityName, { flex: 1 }]}>
          🌀 {t('Twist')}: <Text style={{ color: C.gold }}>{twist.name}</Text>
        </Text>
        <Btn small label={t('Edit')} color={C.muted} onPress={() => setEditing(true)} />
      </View>
      {twist.note ? <Text style={styles.body}>{twist.note}</Text> : null}
    </Card>
  );
}

/** `onDone`: when given, editing was opened from a later step and can be closed. */
function TwistEditor({ game, onDone }: { game: GameState; onDone?: () => void }) {
  const { dispatch } = useGame();
  const { prefs, setPrefs } = usePrefs();
  const current = game.twists[game.round];
  const [name, setName] = useState(current?.name ?? '');
  const [note, setNote] = useState(current?.note ?? '');
  const dirty = name.trim() !== (current?.name ?? '') || note.trim() !== (current?.note ?? '');

  const save = () => {
    const n = name.trim();
    dispatch({ type: 'setTwist', round: game.round, twist: n ? { name: n, note: note.trim() || undefined } : null });
    if (n && !prefs.twistNames.includes(n)) setPrefs({ twistNames: [n, ...prefs.twistNames].slice(0, 20) });
    onDone?.();
  };

  return (
    <Card style={{ borderColor: C.gold }}>
      <Text style={styles.abilityName}>🌀 {t('Twist card for round {n}', { n: game.round })}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={t('Card name')}
        placeholderTextColor={C.muted}
        style={[styles.input, { marginTop: 6 }]}
      />
      {prefs.twistNames.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {prefs.twistNames.slice(0, 8).map((n) => (
            <Btn key={n} small label={n} color={n === name ? C.gold : C.muted} onPress={() => setName(n)} />
          ))}
        </View>
      ) : null}
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t('What it does (optional, shown all round)')}
        placeholderTextColor={C.muted}
        multiline
        style={[styles.input, { marginTop: 6, minHeight: 60, textAlignVertical: 'top' }]}
      />
      <View style={[styles.row, { marginTop: 8 }]}>
        <View style={{ flex: 1 }}>
          <Btn small label={current ? t('Update twist') : t('Save twist')} disabled={!dirty} onPress={save} />
        </View>
        {onDone ? <Btn small label={t('Cancel')} color={C.muted} onPress={onDone} /> : null}
        {current ? (
          <Btn
            small
            label={t('Clear')}
            color={C.muted}
            onPress={() => {
              dispatch({ type: 'setTwist', round: game.round, twist: null });
              setName('');
              setNote('');
            }}
          />
        ) : null}
      </View>
    </Card>
  );
}
