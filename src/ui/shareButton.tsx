import { useState } from 'react';
import type { GameRecord } from '../game/history';
import { shareRecord } from '../game/share';
import { Btn } from './components';
import { C } from './theme';
import { t } from '../i18n';

/** Share a game; says "Copied" when the web fallback put it on the clipboard. */
export function ShareBtn({ record, big }: { record: GameRecord; big?: boolean }) {
  const [status, setStatus] = useState<string>();
  return (
    <Btn
      small={!big}
      label={status ?? t('Share')}
      color={C.me}
      onPress={() =>
        shareRecord(record).then((s) => {
          if (s === 'shared') return;
          setStatus(s === 'copied' ? t('Copied ✓') : t('Couldn’t share'));
          setTimeout(() => setStatus(undefined), 2000);
        })
      }
    />
  );
}
