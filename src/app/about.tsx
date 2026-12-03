// What the app's rules data is based on, so it can be checked against new releases.
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { CATALOG, CATALOG_CHECKED } from '../data/catalog';
import { sortByFactionAndName } from '../data/group';
import { ERRATA_LOG, SOURCES_REVIEWED } from '../data/errata';
import { SPEARHEADS, spearheadById } from '../data/spearheads';
import { CORE_RULES_VERSION, DATA_VERSION } from '../data/version';
import { SpearheadThumb } from '../ui/art';
import { Card, SectionTitle, styles } from '../ui/components';
import { C, S } from '../ui/theme';
import { t } from '../i18n';


export default function AboutScreen() {
  const missing = CATALOG.filter((c) => !c.entered);
  const sorted = sortByFactionAndName(SPEARHEADS);
  return (
    <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 40 }}>
      <Card>
        <Row label={t('Data version')} value={DATA_VERSION} />
        <Row label={t('Core rules')} value={t(CORE_RULES_VERSION)} />
        <Row label={t('Spearhead list')} value={t('{n} official Spearheads, checked {d}', { n: CATALOG.length, d: CATALOG_CHECKED })} />
        <Row label={t('Checked against the official downloads')} value={SOURCES_REVIEWED ?? t('never')} />
        <Row label={t('Full rules entered')} value={t('{n} of {m}', { n: SPEARHEADS.length, m: CATALOG.length })} />
        <Row label={t('Twist cards')} value={t('Not included: enter the card you draw at the start of each round.')} />
      </Card>
      <Text style={styles.muted}>
        {t('Ability effects are paraphrased summaries written for this app, never the official text. When Games Workshop publishes a new Spearhead or a rules update, compare its date with the ones below.')}
      </Text>

      <SectionTitle>{t('Rules updates applied')}</SectionTitle>
      {ERRATA_LOG.map((e) => (
        <Card key={e.url}>
          <Pressable onPress={() => Linking.openURL(e.url).catch(() => {})}>
            <Text style={styles.abilityName}>{e.document} ↗</Text>
          </Pressable>
          <Text style={styles.muted}>{t('Published {p} · applied {a}', { p: e.published, a: e.applied })}</Text>
          {e.changes.map((c, i) => (
            <Text key={i} style={styles.body}>
              • {c.spearheadId ? <Text style={{ color: C.gold }}>{spearheadById(c.spearheadId)?.name ?? c.spearheadId}: </Text> : null}
              {c.text}
            </Text>
          ))}
        </Card>
      ))}

      {missing.length ? (
        <>
          <SectionTitle>{t('Roster only')} ({missing.length})</SectionTitle>
          {missing.map((c) => (
            <Text key={c.id} style={styles.body}>
              • {c.name} <Text style={styles.muted}>({c.faction})</Text>
            </Text>
          ))}
        </>
      ) : null}

      <SectionTitle>{t('Sources per Spearhead')}</SectionTitle>
      {sorted.map((s) => (
        <Pressable key={s.id} onPress={() => Linking.openURL(s.source.url).catch(() => {})}>
          {({ pressed }) => (
            <View style={[styles.listRow, { gap: 10, opacity: pressed ? 0.6 : 1 }]}>
              <SpearheadThumb id={s.id} faction={s.faction} size={28} />
              <View style={{ flex: 1 }}>
                <Text style={styles.abilityName}>{s.name}</Text>
                <Text style={styles.muted}>{s.source.date.replace(/^checked /, `${t('checked')} `)} · PDF ↗</Text>
              </View>
            </View>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ paddingVertical: 5 }}>
      <Text style={[styles.muted, { color: C.gold, fontWeight: '700' }]}>{label}</Text>
      <Text style={[styles.body, { marginTop: 1 }]}>{value}</Text>
    </View>
  );
}
