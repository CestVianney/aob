import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { groupByFaction, matchesQuery, sortByFactionAndName } from '../../data/group';
import { SPEARHEADS } from '../../data/spearheads';
import { DATA_VERSION } from '../../data/version';
import { exportBackup, parseBackup, pickBackupText, restoreBackup } from '../../game/backup';
import { usePrefs, type Prefs } from '../../game/prefs';
import { confirm, notify } from '../../ui/confirm';
import { SpearheadThumb } from '../../ui/art';
import { Btn, Card, SectionTitle, styles } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t, tn } from '../../i18n';

type BoolKey = { [K in keyof Prefs]: Prefs[K] extends boolean ? K : never }[keyof Prefs];

export default function SettingsScreen() {
  const { prefs, setPrefs, toggleFavorite, replaceAll } = usePrefs();
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    try {
      const s = await exportBackup();
      notify(t('Backup ready: {games}, {photos}{game}.', { games: tn(s.games, '{n} finished game', '{n} finished games'), photos: tn(s.photos, '{n} photo', '{n} photos'), game: s.inProgress ? t(', and the game in progress') : '' }));
    } catch (e) {
      notify(t('The backup failed ({error}).', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    let text: string | null;
    try {
      text = await pickBackupText();
    } catch (e) {
      return notify(t('Couldn’t open the file ({error}).', { error: e instanceof Error ? e.message : String(e) }));
    }
    if (!text) return;
    let parsed: ReturnType<typeof parseBackup>;
    try {
      parsed = parseBackup(text);
    } catch {
      return notify(t('This file isn’t a Spearhead Companion backup.'));
    }
    const { backup, summary } = parsed;
    confirm(
      t('Restore this backup ({games}, {photos})? It replaces your current settings, history, game in progress and photos.', { games: tn(summary.games, '{n} finished game', '{n} finished games'), photos: tn(summary.photos, '{n} photo', '{n} photos') }),
      () => {
        replaceAll(() => restoreBackup(backup))
          .then(() => notify(t('Backup restored.')))
          .catch((e) => notify(t('The restore failed ({error}).', { error: e instanceof Error ? e.message : String(e) })));
      },
    );
  };
  const [query, setQuery] = useState('');
  const groups = groupByFaction(sortByFactionAndName(SPEARHEADS.filter((s) => matchesQuery(s, query))));
  const remembered = Object.keys(prefs.lastPicks).length;

  const option = (key: BoolKey, title: string, hint: string) => (
    <View style={[styles.row, { paddingVertical: 8 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.abilityName}>{t(title)}</Text>
        <Text style={styles.muted}>{t(hint)}</Text>
      </View>
      <Switch
        value={prefs[key]}
        onValueChange={(v) => setPrefs({ [key]: v })}
        trackColor={{ false: C.border, true: C.goldDim }}
        thumbColor={prefs[key] ? C.gold : C.muted}
      />
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <SectionTitle>{t('Language')}</SectionTitle>
      <Card style={{ ...styles.row, gap: 8 }}>
        {(['en', 'fr'] as const).map((l) => (
          <View key={l} style={{ flex: 1 }}>
            <Btn label={l === 'en' ? 'English' : 'Français'} color={prefs.language === l ? C.gold : C.muted} onPress={() => setPrefs({ language: l })} />
          </View>
        ))}
      </Card>
      <Text style={[styles.muted, { marginBottom: 4 }]}>{t('Ability names and texts stay in English, as on the official cards.')}</Text>

      <SectionTitle>{t('Game options')}</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {option('keepAwake', 'Keep screen on', 'The screen won’t go to sleep while a game is running.')}
        {option('previewNext', 'Preview upcoming abilities', 'Shows what unlocks at the next steps, so you can prepare (position a unit, keep a hero close) before acting.')}
        {option('showReminders', 'Rule reminders', 'Short reminders at the right moment: double turns, underdog, reinforcements, reserves, scoring, last round.')}
        {option('showClock', 'Chess clock', 'Time spent by each player, following whose turn it is. Tap Pause for breaks.')}
        {option('warnUnused', 'Warn about unused abilities', 'Ask before “Next step” if a limited ability of this step hasn’t been used.')}
        {option('showVerify', 'Show “To check” markers', 'Flags values that couldn’t be read cleanly from the PDFs.')}
      </Card>

      <SectionTitle>{t('Rules data')}</SectionTitle>
      <Link href="/about" asChild>
        <Pressable style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.6 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.abilityName}>{t('About the data')}</Text>
            <Text style={styles.muted}>{t('Version {v} · sources and coverage', { v: DATA_VERSION })}</Text>
          </View>
          <Text style={{ color: C.gold, fontSize: 18 }}>›</Text>
        </Pressable>
      </Link>

      <SectionTitle>{t('Backup')}</SectionTitle>
      <Card>
        <Text style={[styles.muted, { marginBottom: 8 }]}>
          {t('Save everything (settings, history, game in progress, photos) to one file you can keep in Drive or send to your new phone.')}
        </Text>
        <View style={[styles.row, { gap: 8 }]}>
          <View style={{ flex: 1 }}>
            <Btn label={busy ? t('Preparing…') : t('Export backup')} disabled={busy} onPress={doExport} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn label={t('Restore backup')} color={C.muted} disabled={busy} onPress={doImport} />
          </View>
        </View>
      </Card>

      <SectionTitle>{t('Remembered picks')}</SectionTitle>
      <Card style={{ ...styles.row, gap: 10 }}>
        <Text style={[styles.body, { flex: 1, marginTop: 0 }]}>
          {remembered
            ? tn(remembered, 'Regiment and enhancement remembered for {n} Spearhead.', 'Regiment and enhancement remembered for {n} Spearheads.')
            : t('Your regiment and enhancement picks are remembered when you start a game.')}
        </Text>
        <Btn small label={t('Clear')} color={C.muted} disabled={!remembered} onPress={() => setPrefs({ lastPicks: {} })} />
      </Card>

      <SectionTitle>{t('My Spearheads')} ({prefs.favorites.length})</SectionTitle>
      <Text style={[styles.muted, { marginBottom: 8 }]}>
        {t('Tap ☆ to mark the armies you own. They’re listed first when you set up a game.')}
      </Text>
      {option('onlyFavorites', 'Only show my Spearheads at setup', 'You can still search all of them.')}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('Search a Spearhead or faction…')}
        placeholderTextColor={C.muted}
        autoCorrect={false}
        style={[styles.input, { marginTop: 6 }]}
      />
      {groups.map((g) => (
        <View key={g.faction}>
          <Text style={styles.factionTitle}>{g.faction}</Text>
          {g.items.map((s) => {
            const fav = prefs.favorites.includes(s.id);
            return (
              <Pressable
                key={s.id}
                onPress={() => toggleFavorite(s.id)}
                style={({ pressed }) => [styles.listRow, fav && { borderColor: C.gold }, pressed && { backgroundColor: C.cardAlt }]}
              >
                <SpearheadThumb id={s.id} faction={s.faction} size={30} />
                <Text style={[styles.abilityName, { flex: 1, marginLeft: 10 }, fav && { color: C.gold }]}>{s.name}</Text>
                <Text style={{ color: fav ? C.gold : C.muted, fontSize: 22 }}>{fav ? '★' : '☆'}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}
