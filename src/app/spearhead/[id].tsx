import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { spearheadPhotoKey } from '../../game/photos';
import { Banner, UnitThumb } from '../../ui/art';
import { CATALOG } from '../../data/catalog';
import { errataFor } from '../../data/errata';
import { spearheadById, unitById } from '../../data/spearheads';
import type { Spearhead } from '../../data/types';
import { AbilityView, Card, SectionTitle, styles } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t } from '../../i18n';

export default function SpearheadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = CATALOG.find((c) => c.id === id);
  const sh = spearheadById(id);
  if (!entry && !sh) return <Text style={styles.body}>{t('Spearhead not found.')}</Text>;

  const pdf = entry?.pdf ?? sh?.source.url;
  return (
    <ScrollView contentContainerStyle={{ padding: S.pad }}>
      <Stack.Screen options={{ title: entry?.name ?? sh?.name }} />
      <Banner photoKey={spearheadPhotoKey(id)} faction={entry?.faction ?? sh?.faction} />
      <Text style={styles.muted}>{entry?.faction ?? sh?.faction}</Text>
      <ErrataNote id={id} />
      {sh ? <FullRules sh={sh} /> : entry ? <RosterOnly general={entry.general} units={entry.units} note={entry.note} /> : null}
      {pdf ? (
        <Pressable onPress={() => Linking.openURL(pdf)}>
          <Text style={[styles.muted, { marginTop: 16, textDecorationLine: 'underline' }]}>{t('Official PDF (Warhammer Community)')}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

/** Official rules updates already applied to this army's data. */
function ErrataNote({ id }: { id: string }) {
  const changes = errataFor(id);
  if (!changes.length) return null;
  return (
    <Card style={{ borderColor: C.gold, marginTop: 8 }}>
      <Text style={styles.abilityName}>📜 {t('Updated by official rules updates')}</Text>
      {changes.map((c, i) => (
        <Text key={i} style={styles.body}>
          • {c.text} <Text style={styles.muted}>({c.document})</Text>
        </Text>
      ))}
    </Card>
  );
}

function RosterOnly({ general, units, note }: { general: string; units: string[]; note?: string }) {
  return (
    <>
      {note ? <Text style={styles.body}>{note}</Text> : null}
      <SectionTitle>{t('Roster')}</SectionTitle>
      <Card>
        <Text style={styles.abilityName}>
          {general}
          <Text style={{ color: C.gold }}>  ★ {t('General')}</Text>
        </Text>
        {units.map((u, i) => (
          <Text key={i} style={[styles.body, { marginTop: 6 }]}>{u}</Text>
        ))}
      </Card>
      <Text style={styles.verify}>
        {t('Rules (warscrolls, battle traits, enhancements) not entered yet: this army cannot be tracked in a game yet.')}
      </Text>
    </>
  );
}

function FullRules({ sh }: { sh: Spearhead }) {
  return (
    <>
      <Text style={styles.body}>{sh.summary}</Text>

      <SectionTitle>{t('Roster')}</SectionTitle>
      {sh.roster.map((r, i) => {
        const u = unitById(r.unitId);
        if (!u) return null;
        return (
          <Link key={i} href={{ pathname: '/unit/[id]', params: { id: u.id } }} asChild>
            <Pressable>
              <Card style={{ ...styles.row, gap: 12 }}>
                <UnitThumb unit={u} faction={sh.faction} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.abilityName}>
                    {r.models > 1 ? `${r.models} ` : ''}
                    {u.name}
                    {r.isGeneral ? <Text style={{ color: C.gold }}>  ★ {t('General')}</Text> : null}
                  </Text>
                  <Text style={styles.muted}>
                    {t('Move')} {u.move} · {t('Health')} {u.health} · {t('Save')} {u.save} · {t('Control')} {u.control}
                  </Text>
                </View>
              </Card>
            </Pressable>
          </Link>
        );
      })}

      <SectionTitle>{t('Battle traits')}</SectionTitle>
      <Card>{sh.battleTraits.map((a) => <AbilityView key={a.id} ability={a} />)}</Card>

      <SectionTitle>{t('Regiment abilities (pick 1)')}</SectionTitle>
      <Card>{sh.regimentAbilities.map((a) => <AbilityView key={a.id} ability={a} />)}</Card>

      <SectionTitle>{t('Enhancements (pick 1, for your general)')}</SectionTitle>
      <Card>{sh.enhancements.map((a) => <AbilityView key={a.id} ability={a} />)}</Card>
      {sh.boons ? (
        <>
          <SectionTitle>{sh.boons.title} ({t('gained during the battle')})</SectionTitle>
          <Card>{sh.boons.options.map((a) => <AbilityView key={a.id} ability={a} />)}</Card>
        </>
      ) : null}
    </>
  );
}
