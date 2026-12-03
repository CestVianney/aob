import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CATALOG, CATALOG_CHECKED, type CatalogEntry } from '../../data/catalog';
import { UNITS } from '../../data/spearheads';
import { SpearheadThumb, UnitThumb } from '../../ui/art';
import { Card, SectionTitle, Tag, styles } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t } from '../../i18n';

const FACTIONS = [...new Set(CATALOG.map((c) => c.faction))].sort();

function matches(c: CatalogEntry, q: string) {
  return `${c.name} ${c.faction} ${c.general} ${c.units.join(' ')}`.toLowerCase().includes(q);
}

export default function Armies() {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const entries = useMemo(() => (query ? CATALOG.filter((c) => matches(c, query)) : CATALOG), [query]);
  const units = useMemo(
    () => (query ? UNITS.filter((u) => `${u.name} ${u.keywords.join(' ')}`.toLowerCase().includes(query)) : []),
    [query],
  );
  const enteredCount = CATALOG.filter((c) => c.entered).length;

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={t('Search Spearhead, faction or unit…')}
        placeholderTextColor={C.muted}
        style={{ backgroundColor: C.card, color: C.text, borderRadius: S.radius, padding: 12, borderWidth: 1, borderColor: C.border }}
      />
      <Link href="/rules" asChild>
        <Pressable style={({ pressed }) => [styles.listRow, { marginTop: 8, marginBottom: 0 }, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.abilityName, { flex: 1 }]}>🔎 {t('Search rules and abilities')}</Text>
          <Text style={{ color: C.gold, fontSize: 18 }}>›</Text>
        </Pressable>
      </Link>
      <Text style={[styles.muted, { marginTop: 8 }]}>
        {t('{n} official Spearheads · {m} with full rules · list checked {d}', { n: CATALOG.length, m: enteredCount, d: CATALOG_CHECKED })}
      </Text>

      {units.length > 0 && (
        <>
          <SectionTitle>{t('Unit sheets')} ({units.length})</SectionTitle>
          {units.map((u) => (
            <Link key={u.id} href={{ pathname: '/unit/[id]', params: { id: u.id } }} asChild>
              <Pressable>
                <Card style={{ ...styles.row, gap: 12 }}>
                  <UnitThumb unit={u} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.abilityName}>{u.name}</Text>
                    <Text style={styles.muted}>{u.keywords.join(', ')}</Text>
                  </View>
                </Card>
              </Pressable>
            </Link>
          ))}
        </>
      )}

      {FACTIONS.map((f) => {
        const list = entries.filter((c) => c.faction === f);
        if (!list.length) return null;
        return (
          <View key={f}>
            <SectionTitle>{f}</SectionTitle>
            {list.map((c) => (
              <Link key={c.id} href={{ pathname: '/spearhead/[id]', params: { id: c.id } }} asChild>
                <Pressable>
                  <Card style={{ ...styles.row, gap: 12, alignItems: 'flex-start', ...(c.entered ? { borderColor: C.goldDim } : null) }}>
                    <SpearheadThumb id={c.id} faction={c.faction} size={48} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.row}>
                        <Text style={[styles.abilityName, { flex: 1 }]}>{c.name}</Text>
                        {c.entered ? <Tag label={t('FULL RULES')} color={C.gold} /> : <Tag label={t('ROSTER')} />}
                      </View>
                      <Text style={styles.muted}>★ {c.general}</Text>
                      <Text style={[styles.muted, { marginTop: 2 }]} numberOfLines={2}>
                        {c.units.join(' · ')}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              </Link>
            ))}
          </View>
        );
      })}

      {query && entries.length === 0 && units.length === 0 ? <Text style={styles.body}>{t('No match.')}</Text> : null}
      <Text style={[styles.muted, { marginTop: 16 }]}>
        {t('Source: official Spearhead PDFs on Warhammer Community. Ability effects are paraphrased summaries; check the official cards.')}
      </Text>
    </ScrollView>
  );
}
