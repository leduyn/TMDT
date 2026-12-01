import { Platform } from 'react-native';
import Constants from 'expo-constants';

type ExpoNotificationsModule = {
  setNotificationHandler: (handler: any) => void;
  setNotificationChannelAsync: (id: string, channel: any) => Promise<any>;
  getPermissionsAsync: () => Promise<{ status: string }>;
  requestPermissionsAsync: () => Promise<{ status: string }>;
  getExpoPushTokenAsync: (opts?: { projectId?: string }) => Promise<{ data: string }>;
  addNotificationReceivedListener: (cb: (event: any) => void) => { remove: () => void };
  addNotificationResponseReceivedListener: (cb: (event: any) => void) => { remove: () => void };
  AndroidImportance?: { MAX: number; HIGH: number };
};

let cachedNotifModule: ExpoNotificationsModule | null | undefined = undefined;

function getExpoNotifications(): ExpoNotificationsModule | null {
  if (cachedNotifModule !== undefined) return cachedNotifModule;
  try {
    // Dynamic require so app remains crash-free even in environments without native expo-notifications
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    cachedNotifModule = require('expo-notifications') as ExpoNotificationsModule;
  } catch {
    cachedNotifModule = null;
  }
  return cachedNotifModule;
}

export function configureForegroundPushHandler() {
  const Notifications = getExpoNotifications();
  if (!Notifications) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch {
    // Ignore on unsupported runtime
  }
}

export async function registerForExpoPushTokenAsync(): Promise<{
  token: string;
  platform: string;
  deviceName?: string;
} | null> {
  if (Platform.OS === 'web') return null;

  const Notifications = getExpoNotifications();
  if (!Notifications) return null;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Thông báo chung',
        importance: Notifications.AndroidImportance?.HIGH ?? 4,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#002045',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      (Constants as any)?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    const tokenRes = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();

    if (!tokenRes?.data) return null;

    return {
      token: tokenRes.data,
      platform: Platform.OS.toUpperCase(),
      deviceName: (Constants as any)?.deviceName || `${Platform.OS} device`,
    };
  } catch (err) {
    // Graceful fallback on emulator or Expo Go without EAS projectId
    console.log('Push token registration skipped:', (err as any)?.message || err);
    return null;
  }
}

export function subscribePushListeners(handlers: {
  onReceiveForeground?: (data: Record<string, any>) => void;
  onTapResponse?: (data: Record<string, any>) => void;
}): () => void {
  const Notifications = getExpoNotifications();
  if (!Notifications) return () => {};

  const subs: { remove: () => void }[] = [];
  try {
    if (handlers.onReceiveForeground) {
      subs.push(
        Notifications.addNotificationReceivedListener((notification: any) => {
          const data = notification?.request?.content?.data || {};
          handlers.onReceiveForeground?.(data);
        }),
      );
    }
    if (handlers.onTapResponse) {
      subs.push(
        Notifications.addNotificationResponseReceivedListener((response: any) => {
          const data = response?.notification?.request?.content?.data || {};
          handlers.onTapResponse?.(data);
        }),
      );
    }
  } catch {
    // Ignore listener setup error
  }

  return () => {
    subs.forEach((s) => {
      try {
        s.remove();
      } catch {}
    });
  };
}
