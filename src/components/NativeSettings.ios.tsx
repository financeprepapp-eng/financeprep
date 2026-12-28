// Profile settings built from Apple's own SwiftUI controls via Expo UI.
// Each Host sizes itself to its content vertically, so it can sit in a React Native ScrollView.
import { Button, Divider, Host, HStack, Image, Picker, Spacer, Text, Toggle, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityAddTraits,
  buttonStyle,
  contentShape,
  font,
  foregroundStyle,
  frame,
  labelsHidden,
  pickerStyle,
  shapes,
  tag,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { Fragment } from 'react';

import { LEGAL_LABEL, openLegal } from '@/components/LegalLinks';
import { Card } from '@/components/ui';
import { LEGAL_ORDER } from '@/content/legal';
import { deviceLocale, LOCALE_NAMES, LOCALES, useLocaleStore, useT, type Locale } from '@/i18n';
import { haptics, useHapticsStore } from '@/lib/haptics';
import { playSound, useSoundStore } from '@/lib/sounds';
import { THEME_CHOICES, useThemeStore, type ThemeChoice } from '@/lib/theme';
import { colors, minTouch, scheme } from '@/theme';

/** Picker tag for "follow the device language", which the store keeps as null. */
const DEVICE = 'device';

/** Appearance, language, sounds and haptics in one group, like a section in the iOS Settings app. */
export function NativeSettings() {
  const t = useT();
  const theme = useThemeStore((s) => s.choice);
  const setTheme = useThemeStore((s) => s.setChoice);
  const language = useLocaleStore((s) => s.choice);
  const setLanguage = useLocaleStore((s) => s.setChoice);
  const soundsOn = useSoundStore((s) => s.enabled);
  const setSounds = useSoundStore((s) => s.setEnabled);
  const hapticsOn = useHapticsStore((s) => s.enabled);
  const setHaptics = useHapticsStore((s) => s.setEnabled);
  const row = [frame({ minHeight: minTouch })];
  const title = [foregroundStyle(colors.text)];

  return (
    <Card>
      <Host matchContents={{ vertical: true }} colorScheme={scheme}>
        <VStack alignment="leading" spacing={10}>
          <Text modifiers={title}>{t('profile.theme')}</Text>
          <Picker<ThemeChoice>
            label={t('profile.theme')}
            selection={theme}
            onSelectionChange={(c) => {
              haptics.selection();
              setTheme(c);
            }}
            modifiers={[pickerStyle('segmented'), labelsHidden()]}>
            {THEME_CHOICES.map((c) => (
              <Text key={c} modifiers={[tag(c)]}>
                {t(`profile.theme.${c}`)}
              </Text>
            ))}
          </Picker>

          <Divider />

          <HStack modifiers={row}>
            <Text modifiers={title}>{t('profile.language')}</Text>
            <Spacer />
            <Picker<Locale | typeof DEVICE>
              label={t('profile.language')}
              selection={language ?? DEVICE}
              onSelectionChange={(l) => {
                haptics.selection();
                setLanguage(l === DEVICE ? null : l);
              }}
              modifiers={[pickerStyle('menu'), labelsHidden(), tint(colors.primary)]}>
              <Text modifiers={[tag(DEVICE)]}>{t('profile.languageDevice', { name: LOCALE_NAMES[deviceLocale()] })}</Text>
              {LOCALES.map((l) => (
                <Text key={l} modifiers={[tag(l)]}>
                  {LOCALE_NAMES[l]}
                </Text>
              ))}
            </Picker>
          </HStack>

          <Divider />

          <Toggle
            isOn={soundsOn}
            onIsOnChange={(on) => {
              setSounds(on);
              if (on) playSound('correct');
            }}
            modifiers={[...row, tint(colors.success)]}>
            <Text modifiers={title}>{t('profile.sounds')}</Text>
            <Text modifiers={[foregroundStyle(colors.textMuted), font({ textStyle: 'footnote' })]}>
              {t('profile.soundsHint')}
            </Text>
          </Toggle>

          <Divider />

          <Toggle
            isOn={hapticsOn}
            onIsOnChange={(on) => {
              setHaptics(on);
              if (on) haptics.selection();
            }}
            modifiers={[...row, tint(colors.success)]}>
            <Text modifiers={title}>{t('profile.haptics')}</Text>
            <Text modifiers={[foregroundStyle(colors.textMuted), font({ textStyle: 'footnote' })]}>
              {t('profile.hapticsHint')}
            </Text>
          </Toggle>
        </VStack>
      </Host>
    </Card>
  );
}

/** The legal texts as list rows with a chevron. Goes inside the Legal card. */
export function NativeLegalRows() {
  const t = useT();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme}>
      <VStack alignment="leading" spacing={0}>
        {LEGAL_ORDER.map((d, i) => (
          <Fragment key={d}>
            {i > 0 && <Divider />}
            <Button onPress={() => openLegal(d)} modifiers={[buttonStyle('plain'), accessibilityAddTraits(['isLink'])]}>
              <HStack modifiers={[frame({ minHeight: minTouch }), contentShape(shapes.rectangle())]}>
                <Text modifiers={[foregroundStyle(colors.text)]}>{t(LEGAL_LABEL[d])}</Text>
                <Spacer />
                <Image systemName="chevron.right" size={13} color={colors.textMuted} />
              </HStack>
            </Button>
          </Fragment>
        ))}
        <Divider />
        <Button onPress={() => router.push('/licenses')} modifiers={[buttonStyle('plain'), accessibilityAddTraits(['isLink'])]}>
          <HStack modifiers={[frame({ minHeight: minTouch }), contentShape(shapes.rectangle())]}>
            <Text modifiers={[foregroundStyle(colors.text)]}>{t('licenses.title')}</Text>
            <Spacer />
            <Image systemName="chevron.right" size={13} color={colors.textMuted} />
          </HStack>
        </Button>
      </VStack>
    </Host>
  );
}
