// Illustrations: the player's photo if they added one, otherwise a generated emblem.
import { Image, Platform, Text, View } from 'react-native';
import { SPEARHEADS } from '../data/spearheads';
import type { Unit } from '../data/types';
import { spearheadPhotoKey, unitPhotoKey, usePhotos } from '../game/photos';
import { Btn, styles } from './components';
import { FactionShield, factionColor, UnitBadge, unitType } from './emblems';
import { C, S } from './theme';
import { t } from '../i18n';

/** Faction of the (first) Spearhead fielding this unit. */
export function unitFaction(unitId: string) {
  return SPEARHEADS.find((s) => s.roster.some((r) => r.unitId === unitId))?.faction;
}

function Photo({ uri, size, round }: { uri: string; size: number; round?: boolean }) {
  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      style={{ width: size, height: size, borderRadius: round ? size / 2 : 8, borderWidth: 1, borderColor: C.border }}
    />
  );
}

/** Small square thumbnail for lists. */
export function SpearheadThumb({ id, faction, size = 40 }: { id: string; faction: string; size?: number }) {
  const uri = usePhotos().photos[spearheadPhotoKey(id)];
  return (
    <View style={{ width: size, alignItems: 'center' }}>
      {uri ? <Photo uri={uri} size={size} /> : <FactionShield faction={faction} size={size * 0.85} />}
    </View>
  );
}

export function UnitThumb({ unit, faction, size = 40 }: { unit: Unit; faction?: string; size?: number }) {
  const uri = usePhotos().photos[unitPhotoKey(unit.id)];
  return uri ? <Photo uri={uri} size={size} round /> : <UnitBadge unit={unit} faction={faction ?? unitFaction(unit.id)} size={size} />;
}

/** Large banner at the top of a detail page, with photo buttons. */
export function Banner({
  photoKey,
  faction,
  unit,
}: {
  photoKey: string;
  faction?: string;
  unit?: Unit;
}) {
  const { photos, pickPhoto, removePhoto } = usePhotos();
  const uri = photos[photoKey];
  const tint = faction ? factionColor(faction) : C.gold;
  return (
    <View style={{ marginBottom: 10 }}>
      {uri ? (
        <Image
          source={{ uri }}
          resizeMode="cover"
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: S.radius, borderWidth: 1, borderColor: C.border }}
        />
      ) : (
        <View
          style={{
            height: 150,
            borderRadius: S.radius,
            borderWidth: 1,
            borderColor: tint,
            backgroundColor: C.card,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {unit ? <UnitBadge unit={unit} faction={faction} size={84} /> : faction ? <FactionShield faction={faction} size={84} /> : null}
          {unit ? <Text style={[styles.muted, { color: tint, fontWeight: '700' }]}>{unitType(unit).label}</Text> : null}
        </View>
      )}
      <View style={[styles.row, { marginTop: 8, flexWrap: 'wrap' }]}>
        {Platform.OS !== 'web' ? (
          <Btn small label={t('📷 Take photo')} color={C.muted} onPress={() => pickPhoto(photoKey, 'camera')} />
        ) : null}
        <Btn small label={uri ? t('🖼 Change photo') : t('🖼 Add photo')} color={C.muted} onPress={() => pickPhoto(photoKey, 'library')} />
        {uri ? <Btn small label={t('Remove')} color={C.opp} onPress={() => removePhoto(photoKey)} /> : null}
      </View>
    </View>
  );
}
