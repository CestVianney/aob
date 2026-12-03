// Plain-text summary of a finished game, sent through the phone's share sheet.
import { Platform, Share } from 'react-native';
import { spearheadById } from '../data/spearheads';
import { formatClock } from '../ui/clock';
import { resultOf, type GameRecord } from './history';
import { totalScore } from './state';
import { t, dateLocale } from '../i18n';

const RESULT = { win: 'Victory', loss: 'Defeat', draw: 'Draw' } as const;

export function recordText(r: GameRecord) {
  const me = spearheadById(r.spearheadId);
  const opp = r.oppSpearheadId ? spearheadById(r.oppSpearheadId)?.name : undefined;
  const lines = [
    `⚔ Spearhead · ${t(RESULT[resultOf(r)])} ${totalScore(r.score.me)}–${totalScore(r.score.opp)}`,
    `${me?.name ?? t('Unknown army')} ${t('vs')} ${opp ?? t('unknown army')}`,
  ];
  const regiment = me?.regimentAbilities.find((a) => a.id === r.regimentId)?.name;
  const enhancement = me?.enhancements.find((a) => a.id === r.enhancementId)?.name;
  if (regiment || enhancement) lines.push([regiment, enhancement].filter(Boolean).join(' · '));
  lines.push('');
  r.score.me.forEach((m, i) => {
    const twist = r.twists?.[i];
    lines.push(`${t('Round {n}', { n: i + 1 })}: ${m}–${r.score.opp[i]}${twist ? `  (${t('twist')}: ${twist})` : ''}`);
  });
  if (r.clock) lines.push('', `⏱ ${formatClock(r.clock.me)} / ${formatClock(r.clock.opp)}`);
  lines.push('', new Date(r.finishedAt).toLocaleDateString(dateLocale()));
  return lines.join('\n');
}

/** Share sheet on phones; on the web, the browser's share or the clipboard. Resolves to what happened. */
export async function shareRecord(r: GameRecord): Promise<'shared' | 'copied' | 'failed'> {
  const message = recordText(r);
  if (Platform.OS === 'web') {
    const nav = globalThis.navigator as Navigator | undefined;
    try {
      if (nav?.share) {
        await nav.share({ text: message });
        return 'shared';
      }
      await nav?.clipboard?.writeText(message);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  try {
    await Share.share({ message });
    return 'shared';
  } catch {
    return 'failed';
  }
}
