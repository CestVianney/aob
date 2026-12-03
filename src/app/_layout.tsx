import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PrefsProvider } from '../game/prefs';
import { HistoryProvider } from '../game/history';
import { PhotosProvider } from '../game/photos';
import { GameProvider } from '../game/state';
import { C } from '../ui/theme';
import { t } from '../i18n';

export default function RootLayout() {
  return (
    <PrefsProvider>
      <PhotosProvider>
        <HistoryProvider>
          <GameProvider>
            <StatusBar style="light" />
            <Screens />
          </GameProvider>
        </HistoryProvider>
      </PhotosProvider>
    </PrefsProvider>
  );
}

/** Rendered inside PrefsProvider, so titles use the saved language. */
function Screens() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.gold,
        headerTitleStyle: { color: C.text },
        contentStyle: { backgroundColor: C.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="spearhead/[id]" options={{ title: t('Spearhead') }} />
      <Stack.Screen name="unit/[id]" options={{ title: t('Unit') }} />
      <Stack.Screen name="rules" options={{ title: t('Rules search') }} />
      <Stack.Screen name="about" options={{ title: t('About the data') }} />
    </Stack>
  );
}
