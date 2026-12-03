// Who controls each objective; the end-of-turn scoring reads it.
import { Pressable, Text, View } from 'react-native';
import { OBJECTIVES, objectiveCounts, useGame, type GameState } from '../game/state';
import { Card, styles } from './components';
import { C } from './theme';
import { t } from '../i18n';

export function ObjectivesCard({ game }: { game: GameState }) {
  const { dispatch } = useGame();
  const n = objectiveCounts(game);
  return (
    <Card style={{ paddingVertical: 8 }}>
      <View style={[styles.row, { marginBottom: 6 }]}>
        <Text style={[styles.abilityName, { flex: 1 }]}>◎ {t('Objectives')}</Text>
        <Text style={styles.muted}>
          <Text style={{ color: C.me, fontWeight: '800' }}>{t('Me')} {n.me}</Text> · <Text style={{ color: C.opp, fontWeight: '800' }}>{t('Opp')} {n.opp}</Text>
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {OBJECTIVES.map((name, i) => {
          const owner = game.objectives[i];
          const color = owner === 'me' ? C.me : owner === 'opp' ? C.opp : C.border;
          return (
            <Pressable
              key={name}
              onPress={() => dispatch({ type: 'cycleObjective', index: i })}
              accessibilityLabel={`${name}: ${owner === 'me' ? t('Me') : owner === 'opp' ? t('Opponent') : t('nobody')}`}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                paddingVertical: 6,
                borderRadius: 8,
                borderWidth: 1.5,
                borderColor: color,
                backgroundColor: owner ? color + '33' : 'transparent',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ color: owner ? C.text : C.muted, fontWeight: '800', fontSize: 10 }} numberOfLines={1} adjustsFontSizeToFit>
                {name}
              </Text>
              <Text style={{ color: owner ? color : C.muted, fontSize: 11, fontWeight: '700' }}>
                {owner === 'me' ? t('ME') : owner === 'opp' ? t('OPP') : '—'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.muted, { marginTop: 6 }]}>{t('Tap to change control: nobody → me → opponent.')}</Text>
    </Card>
  );
}
