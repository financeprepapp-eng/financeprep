// Floating color theme + light/dark switcher for the web preview build only
// (EXPO_PUBLIC_PREVIEW_SWITCHER=1). Never shown in the store app.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResolvedScheme, useThemeStore } from '@/lib/theme';
import { PALETTE_IDS, PALETTES } from '@/theme';

export const previewSwitcherEnabled = process.env.EXPO_PUBLIC_PREVIEW_SWITCHER === '1';

export function PreviewSwitcher() {
  const insets = useSafeAreaInsets();
  const palette = useThemeStore((s) => s.palette);
  const setPalette = useThemeStore((s) => s.setPalette);
  const setChoice = useThemeStore((s) => s.setChoice);
  const scheme = useResolvedScheme();
  const [open, setOpen] = useState(false);
  if (!previewSwitcherEnabled) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 150 }]}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Theme switcher" onPress={() => setOpen((o) => !o)} style={styles.mode}>
          <Ionicons name={open ? 'chevron-forward' : 'color-palette'} size={16} color="#FFFFFF" />
        </Pressable>
        {open && (
          <>
        {PALETTE_IDS.map((id) => {
          const p = PALETTES[id];
          const on = id === palette;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={id}
              onPress={() => setPalette(id)}
              style={[styles.dot, { backgroundColor: p.swatch[0], borderColor: on ? '#FFFFFF' : 'transparent' }]}>
              <View style={[styles.inner, { backgroundColor: p.swatch[1] }]} />
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Light / Dark"
          onPress={() => setChoice(scheme === 'dark' ? 'light' : 'dark')}
          style={styles.mode}>
          <Ionicons name={scheme === 'dark' ? 'sunny' : 'moon'} size={16} color="#FFFFFF" />
        </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 6, zIndex: 999 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(10,10,20,0.72)',
  },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'flex-end', justifyContent: 'flex-end' },
  inner: { width: 10, height: 10, borderRadius: 5 },
  mode: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
