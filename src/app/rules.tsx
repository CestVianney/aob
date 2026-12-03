// Search across core rules, every Spearhead's abilities and every unit's abilities.
import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CORE_RULES } from '../data/rules';
import { SPEARHEADS, UNITS } from '../data/spearheads';
import type { Ability, Weapon } from '../data/types';
import { Card, SectionTitle, styles, timingLabel } from '../ui/components';
import { C, S } from '../ui/theme';
import { t, tn } from '../i18n';

type Hit =
  | { kind: 'core'; key: string; title: string; text: string }
  | { kind: 'ability'; key: string; ability: Ability; source: string; link: { pathname: '/spearhead/[id]' | '/unit/[id]'; id: string } }
  | { kind: 'weapon'; key: string; weapon: Weapon; unitName: string; unitId: string };

const MAX_RESULTS = 60;

/** Everything searchable, built once. */
function buildIndex() {
  const items: { hay: string; hit: Hit }[] = CORE_RULES.map((r) => ({
    hay: `${r.title} ${r.text} ${r.tags ?? ''} ${t(r.title)} ${t(r.text)}`.toLowerCase(),
    hit: { kind: 'core', key: `core:${r.id}`, title: r.title, text: r.text },
  }));
  const add = (a: Ability, source: string, link: Extract<Hit, { kind: 'ability' }>['link'], key: string) =>
    items.push({
      hay: `${a.name} ${a.declare ?? ''} ${a.effect} ${source}`.toLowerCase(),
      hit: { kind: 'ability', key, ability: a, source, link },
    });
  for (const sh of SPEARHEADS) {
    const link = { pathname: '/spearhead/[id]' as const, id: sh.id };
    sh.battleTraits.forEach((a) => add(a, `${sh.name} · ${t('Battle trait')}`, link, `${sh.id}:t:${a.id}`));
    sh.regimentAbilities.forEach((a) => add(a, `${sh.name} · ${t('Regiment ability')}`, link, `${sh.id}:r:${a.id}`));
    sh.enhancements.forEach((a) => add(a, `${sh.name} · ${t('Enhancement')}`, link, `${sh.id}:e:${a.id}`));
  }
  for (const u of UNITS) {
    const link = { pathname: '/unit/[id]' as const, id: u.id };
    u.abilities.forEach((a) => add(a, u.name, link, `${u.id}:${a.id}`));
    u.weapons.forEach((w, i) => {
      if (!w.abilities.length) return;
      items.push({
        hay: `${w.name} ${w.abilities.join(' ')} ${u.name}`.toLowerCase(),
        hit: { kind: 'weapon', key: `${u.id}:w${i}`, weapon: w, unitName: u.name, unitId: u.id },
      });
    });
  }
  return items;
}

export default function RulesScreen() {
  const index = useMemo(buildIndex, []);
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(typeof params.q === 'string' ? params.q : '');
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(() => {
    if (!words.length) return [];
    // Name matches first, then text matches.
    const found = index.filter((i) => words.every((w) => i.hay.includes(w))).map((i) => i.hit);
    const title = (h: Hit) => (h.kind === 'core' ? h.title : h.kind === 'weapon' ? h.weapon.name : h.ability.name).toLowerCase();
    return found.sort((a, b) => Number(!words.every((w) => title(a).includes(w))) - Number(!words.every((w) => title(b).includes(w))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, words.join(' ')]);

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <TextInput
        value={q}
        onChangeText={setQ}
        autoFocus
        autoCorrect={false}
        placeholder={t('Search a rule or ability: ward, anti-charge, cover…')}
        placeholderTextColor={C.muted}
        style={styles.input}
      />
      {words.length ? (
        <Text style={[styles.muted, { marginTop: 8 }]}>
          {results.length ? tn(results.length, '{n} result', '{n} results') : t('No match.')}
          {results.length > MAX_RESULTS ? ` · ${t('showing the first {n}', { n: MAX_RESULTS })}` : ''}
        </Text>
      ) : null}

      {words.length ? (
        results.slice(0, MAX_RESULTS).map((h) => <HitCard key={h.key} hit={h} />)
      ) : (
        <>
          <SectionTitle>{t('Core rules')}</SectionTitle>
          {CORE_RULES.map((r) => (
            <HitCard key={r.id} hit={{ kind: 'core', key: r.id, title: r.title, text: r.text }} />
          ))}
        </>
      )}
      <Text style={[styles.muted, { marginTop: 16 }]}>{t('Paraphrased summaries: check the official rules for exact wording.')}</Text>
    </ScrollView>
  );
}

function HitCard({ hit }: { hit: Hit }) {
  if (hit.kind === 'core')
    return (
      <Card>
        <Text style={styles.abilityName}>{t(hit.title)}</Text>
        <Text style={[styles.timing, { color: C.muted }]}>{t('Core rules')}</Text>
        <Text style={styles.body}>{t(hit.text)}</Text>
      </Card>
    );
  if (hit.kind === 'weapon') {
    const w = hit.weapon;
    return (
      <Link href={{ pathname: '/unit/[id]', params: { id: hit.unitId } }} asChild>
        <Pressable>
          <Card>
            <View style={styles.row}>
              <Text style={[styles.abilityName, { flex: 1 }]}>{w.name}</Text>
              <Text style={{ color: C.gold }}>›</Text>
            </View>
            <Text style={styles.muted}>
              {hit.unitName} · {w.type === 'ranged' ? `${t('Ranged')} ${w.range ?? ''}` : t('Melee')} · A {w.attacks} · {t('Hit')} {w.hit} · {t('Wnd')} {w.wound} · {t('Rnd')} {w.rend} · {t('Dmg')} {w.damage}
            </Text>
            <Text style={styles.timing}>{w.abilities.join(' · ')}</Text>
          </Card>
        </Pressable>
      </Link>
    );
  }
  const a = hit.ability;
  return (
    <Link href={{ pathname: hit.link.pathname, params: { id: hit.link.id } }} asChild>
      <Pressable>
        <Card>
          <View style={styles.row}>
            <Text style={[styles.abilityName, { flex: 1 }]}>{a.name}</Text>
            <Text style={{ color: C.gold }}>›</Text>
          </View>
          <Text style={styles.muted}>{hit.source}</Text>
          <Text style={styles.timing}>{timingLabel(a)}</Text>
          {a.declare ? <Text style={styles.body}>▸ {a.declare}</Text> : null}
          <Text style={styles.body}>{a.effect}</Text>
        </Card>
      </Pressable>
    </Link>
  );
}
