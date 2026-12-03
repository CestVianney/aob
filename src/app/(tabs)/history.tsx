import { ScrollView, Text, View } from 'react-native';
import { spearheadById } from '../../data/spearheads';
import { resultOf, useHistory, type GameRecord, type Result } from '../../game/history';
import { ShareBtn } from '../../ui/shareButton';
import { totalScore } from '../../game/state';
import { SpearheadThumb } from '../../ui/art';
import { Btn, Card, SectionTitle, styles } from '../../ui/components';
import { formatClock } from '../../ui/clock';
import { confirm } from '../../ui/confirm';
import { C, S } from '../../ui/theme';
import { t, tn, dateLocale } from '../../i18n';

const RESULT_STYLE: Record<Result, { label: string; color: string }> = {
  win: { label: 'WIN', color: C.ok },
  draw: { label: 'DRAW', color: C.gold },
  loss: { label: 'LOSS', color: C.opp },
};

const nameOf = (id?: string) => (id ? spearheadById(id)?.name ?? t('Unknown army') : undefined);

interface ArmyStats {
  id: string;
  games: number;
  win: number;
  draw: number;
  loss: number;
  vpFor: number;
  vpAgainst: number;
}

function statsByArmy(records: GameRecord[]) {
  const map = new Map<string, ArmyStats>();
  for (const r of records) {
    const s = map.get(r.spearheadId) ?? { id: r.spearheadId, games: 0, win: 0, draw: 0, loss: 0, vpFor: 0, vpAgainst: 0 };
    s.games += 1;
    s[resultOf(r)] += 1;
    s.vpFor += totalScore(r.score.me);
    s.vpAgainst += totalScore(r.score.opp);
    map.set(r.spearheadId, s);
  }
  return [...map.values()].sort((a, b) => b.games - a.games);
}

export default function HistoryScreen() {
  const { records, removeRecord } = useHistory();
  const stats = statsByArmy(records);
  const total = { win: 0, draw: 0, loss: 0 };
  records.forEach((r) => (total[resultOf(r)] += 1));

  if (!records.length)
    return (
      <View style={{ padding: S.pad }}>
        <Text style={styles.body}>{t('No finished games yet.')}</Text>
        <Text style={[styles.muted, { marginTop: 6 }]}>{t('Games are saved here automatically when you reach the end of round 4.')}</Text>
      </View>
    );

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 40 }}>
      <Card style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14 }}>
        {(['win', 'draw', 'loss'] as Result[]).map((k) => (
          <View key={k} style={{ alignItems: 'center' }}>
            <Text style={{ color: RESULT_STYLE[k].color, fontSize: 26, fontWeight: '900' }}>{total[k]}</Text>
            <Text style={styles.muted}>{t(RESULT_STYLE[k].label)}</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>{t('By army')}</SectionTitle>
      {stats.map((s) => {
        const sh = spearheadById(s.id);
        return (
          <Card key={s.id} style={{ ...styles.row, gap: 12 }}>
            {sh ? <SpearheadThumb id={sh.id} faction={sh.faction} size={40} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.abilityName}>{nameOf(s.id)}</Text>
              <Text style={styles.muted}>
                {tn(s.games, '{n} game', '{n} games')} · {t('{w}W {d}D {l}L · {p}% wins', { w: s.win, d: s.draw, l: s.loss, p: Math.round((100 * s.win) / s.games) })}
              </Text>
              <Text style={styles.muted}>
                {t('Average {a} – {b} VP', { a: (s.vpFor / s.games).toFixed(1), b: (s.vpAgainst / s.games).toFixed(1) })}
              </Text>
            </View>
          </Card>
        );
      })}

      <SectionTitle>{t('Games')}</SectionTitle>
      {records.map((r) => {
        const res = RESULT_STYLE[resultOf(r)];
        const opp = nameOf(r.oppSpearheadId);
        return (
          <Card key={r.id} style={{ borderLeftWidth: 4, borderLeftColor: res.color }}>
            <View style={styles.row}>
              <Text style={[styles.abilityName, { flex: 1 }]}>
                {nameOf(r.spearheadId)}
                <Text style={styles.muted}> {t('vs')} </Text>
                {opp ?? <Text style={styles.muted}>{t('unknown')}</Text>}
              </Text>
              <Text style={{ color: res.color, fontWeight: '900' }}>{t(res.label)}</Text>
            </View>
            <View style={[styles.row, { marginTop: 4 }]}>
              <Text style={[styles.body, { flex: 1, marginTop: 0 }]}>
                <Text style={{ color: C.me, fontWeight: '800' }}>{totalScore(r.score.me)}</Text> –{' '}
                <Text style={{ color: C.opp, fontWeight: '800' }}>{totalScore(r.score.opp)}</Text>
                <Text style={styles.muted}>
                  {'  '}{t('rounds')} {r.score.me.map((m, i) => `${m}-${r.score.opp[i]}`).join(' · ')}
                </Text>
              </Text>
            </View>
            <View style={[styles.row, { marginTop: 4 }]}>
              <Text style={[styles.muted, { flex: 1 }]}>
                {new Date(r.finishedAt).toLocaleDateString(dateLocale())}
                {r.clock ? ` · ⏱ ${formatClock(r.clock.me)} / ${formatClock(r.clock.opp)}` : ''}
              </Text>
              <ShareBtn record={r} />
              <Btn small label={t('Delete')} color={C.muted} onPress={() => confirm(t('Delete this game from the history?'), () => removeRecord(r.id))} />
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
