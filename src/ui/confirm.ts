import { Alert, Platform } from 'react-native';
import { t } from '../i18n';

/** Simple message that also works on web. */
export function notify(message: string) {
  if (Platform.OS === 'web') globalThis.alert?.(message);
  else Alert.alert('', message);
}

/** Yes/Cancel dialog that also works on web. */
export function confirm(message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(message)) onYes();
    return;
  }
  Alert.alert(t('Confirm'), message, [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Yes'), style: 'destructive', onPress: onYes },
  ]);
}
