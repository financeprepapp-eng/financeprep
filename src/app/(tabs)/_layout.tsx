import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, type ColorValue } from 'react-native';

import { Glass, useGlass } from '@/components/Glass';
import { useT } from '@/i18n';
import { colors } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

// Filled icon when the tab is active, outline otherwise.
const icon =
  (name: IconName, outline: IconName) =>
  ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? name : outline} color={color as string} size={size} />
  );

export default function TabsLayout() {
  const t = useT();
  // With glass the bar floats over the content (so it has something to blur);
  // screens add its height as bottom padding via useTabBarInset().
  const glass = useGlass();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: glass
          ? { position: 'absolute', backgroundColor: 'transparent', borderTopWidth: 0, elevation: 0 }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1 },
        tabBarBackground: glass ? () => <Glass style={StyleSheet.absoluteFill} fallback={colors.surface} /> : undefined,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}>
      <Tabs.Screen name="learn" options={{ title: t('tabs.learn'), tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="interview" options={{ title: t('tabs.interview'), tabBarIcon: icon('chatbubbles', 'chatbubbles-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
