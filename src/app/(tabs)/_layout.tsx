import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';
import { C } from '../../ui/theme';
import { t } from '../../i18n';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTitleStyle: { color: C.text },
        tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.border },
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: C.muted,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Game'), tabBarIcon: icon('⚔') }} />
      <Tabs.Screen name="armies" options={{ title: t('Armies'), tabBarIcon: icon('☰') }} />
      <Tabs.Screen name="calc" options={{ title: t('Dice'), tabBarIcon: icon('⚂') }} />
      <Tabs.Screen name="history" options={{ title: t('History'), tabBarIcon: icon('♜') }} />
      <Tabs.Screen name="settings" options={{ title: t('Settings'), tabBarIcon: icon('⚙') }} />
    </Tabs>
  );
}
