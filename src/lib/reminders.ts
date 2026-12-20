import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { tNow } from '@/cms';

const CHANNEL = 'reminders';
const supported = Platform.OS !== 'web';

export function initNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: tNow('notifications.channelName'),
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#2457D6',
    }).catch(() => {});
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/** Schedule a one-off reminder; returns the notification id (or null when not possible). */
export async function scheduleReminder(noteId: string, title: string, at: number): Promise<string | null> {
  if (!supported || at <= Date.now()) return null;
  if (!(await ensureNotificationPermission())) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: title || tNow('notifications.untitled'),
      body: tNow('notifications.body'),
      data: { url: `together://note/${noteId}` },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
  });
}

export async function cancelReminder(id: string | null | undefined) {
  if (!supported || !id) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
