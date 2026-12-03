import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { unitById } from '../../data/spearheads';
import { unitPhotoKey } from '../../game/photos';
import { Banner, unitFaction } from '../../ui/art';
import { AbilityView, Card, SectionTitle, StatLine, Tag, WeaponTable, styles } from '../../ui/components';
import { C, S } from '../../ui/theme';
import { t } from '../../i18n';

export default function UnitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const unit = unitById(id);
  if (!unit) return <Text style={styles.body}>{t('Unit not found.')}</Text>;

  return (
    <ScrollView contentContainerStyle={{ padding: S.pad }}>
      <Stack.Screen options={{ title: unit.name }} />
      <Banner photoKey={unitPhotoKey(unit.id)} faction={unitFaction(unit.id)} unit={unit} />
      <StatLine unit={unit} />
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {unit.keywords.map((k) => (
          <Tag key={k} label={k} color={C.gold} />
        ))}
      </View>
      {unit.composition ? <Text style={styles.muted}>{unit.composition}</Text> : null}
      {unit.verify ? <Text style={styles.verify}>{t('To check')}: {unit.verify}</Text> : null}

      <SectionTitle>{t('Weapons')}</SectionTitle>
      <Card>
        <WeaponTable weapons={unit.weapons} />
      </Card>

      <SectionTitle>{t('Abilities')}</SectionTitle>
      <Card>{unit.abilities.map((a) => <AbilityView key={a.id} ability={a} />)}</Card>
    </ScrollView>
  );
}
