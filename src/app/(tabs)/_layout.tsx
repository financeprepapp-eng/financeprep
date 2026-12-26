import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Platform, StyleSheet, type ColorValue } from 'react-native';

import { Glass, useGlass } from '@/components/Glass';
import { isEnabled } from '@/config/flags';
import { useReducedMotion } from '@/lib/motion';
import { useT } from '@/i18n';
import { colors } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

// iOS: SF Symbols, filled, as Apple's HIG recommends for tab bars (the tint shows the
// selection). Elsewhere: Ionicons, filled when active and outline otherwise.
const icon =
  (symbol: SFSymbol, name: IconName, outline: IconName) =>
  ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => {
    const fallback = <Ionicons name={focused ? name : outline} color={color as string} size={size} />;
    if (Platform.OS !== 'ios') return fallback;
    return <SymbolView name={symbol} tintColor={color} size={size} fallback={fallback} />;
  };

export default function TabsLayout() {
  const t = useT();
  // With glass the bar floats over the content (so it has something to blur);
  // screens add its height as bottom padding via useTabBarInset().
  const glass = useGlass();
  const reduced = useReducedMotion();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Screens slide a little and cross-fade when switching tabs; plain cut with reduce motion.
        animation: reduced ? 'none' : 'shift',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: glass
          ? { position: 'absolute', backgroundColor: 'transparent', borderTopWidth: 0, elevation: 0 }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1 },
        tabBarBackground: glass ? () => <Glass style={StyleSheet.absoluteFill} fallback={colors.surface} /> : undefined,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}>
      <Tabs.Screen name="learn" options={{ title: t('tabs.learn'), tabBarIcon: icon('graduationcap.fill', 'school', 'school-outline') }} />
      {/* href null hides the tab while the Arena is switched off. */}
      <Tabs.Screen
        name="arena"
        options={{ title: t('tabs.arena'), tabBarIcon: icon('trophy.fill', 'trophy', 'trophy-outline'), href: isEnabled('arena') ? undefined : null }}
      />
      <Tabs.Screen name="interview" options={{ title: t('tabs.interview'), tabBarIcon: icon('bubble.left.and.bubble.right.fill', 'chatbubbles', 'chatbubbles-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: icon('person.crop.circle.fill', 'person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
