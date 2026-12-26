import { DatePicker, Host, Text, Toggle, VStack } from '@expo/ui/swift-ui';
import { datePickerStyle, environment, foregroundStyle, frame, labelsHidden, tint } from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Card } from '@/components/ui';
import { useLocale, useT } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { colors, minTouch, scheme } from '@/theme';

import type { ReminderTimePickerProps } from './ReminderTimePicker';

/** "HH:MM" as a Date today, in the device's time zone. */
function toDate(time: string): Date {
  const [hour, minute] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** A switch, and the iOS time wheel while it is on, so any minute can be picked. */
export function ReminderTimePicker({ value, onChange }: ReminderTimePickerProps) {
  const t = useT();
  const locale = useLocale();
  // Turning the switch off and on again brings back the last time.
  const [last, setLast] = useState(value ?? '19:00');

  return (
    <Card style={styles.card}>
      <Host matchContents={{ vertical: true }} colorScheme={scheme}>
        <VStack>
          <Toggle
            isOn={value !== null}
            onIsOnChange={(on) => {
              haptics.selection();
              onChange(on ? last : null);
            }}
            modifiers={[frame({ minHeight: minTouch }), tint(colors.success)]}>
            <Text modifiers={[foregroundStyle(colors.text)]}>{t('reminder.channel')}</Text>
          </Toggle>
          {value !== null && (
            <DatePicker
              title={t('reminder.channel')}
              selection={toDate(value)}
              displayedComponents={['hourAndMinute']}
              onDateChange={(d) => {
                const time = toTime(d);
                setLast(time);
                onChange(time);
              }}
              modifiers={[datePickerStyle('wheel'), labelsHidden(), environment({ key: 'locale', value: locale })]}
            />
          )}
        </VStack>
      </Host>
    </Card>
  );
}

const styles = StyleSheet.create({ card: { alignSelf: 'stretch' } });
