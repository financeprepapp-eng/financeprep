import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { t } from '@/i18n';

/**
 * One local notification a day at "HH:MM". Asks for permission first.
 * Pass null to turn the reminder off. Returns false when permission was denied.
 */
export async function setDailyReminder(time: string | null): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!time) return true;

    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return false;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', {
        name: t('reminder.channel'),
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const [hour, minute] = time.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: t('reminder.title'), body: t('reminder.body') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
    });
    return true;
  } catch (e) {
    console.warn('Reminder setup failed', e);
    return false;
  }
}
