import { Geist_300Light, Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_300Light, GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';

import { useCmsStore } from '@/cms';
import { LockGate } from '@/features/LockGate';
import { initNotifications } from '@/lib/reminders';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Web preview only: remove the browser's default focus ring on text fields (we draw our own).
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const el = document.createElement('style');
  el.textContent = 'input,textarea{outline:none !important}body{background:#F6F5F1}';
  document.head.appendChild(el);
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Geist_300Light,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    GeistMono_300Light,
    GeistMono_400Regular,
    GeistMono_500Medium,
  });
  const [booted, setBooted] = useState(false);
  const onboarded = useSettings((s) => s.onboarded);
  const router = useRouter();
  const segments = useSegments();

  // Boot: local settings + data first (offline), then cached CMS, then refresh CMS in the background.
  useEffect(() => {
    (async () => {
      try {
        await useSettings.getState().load();
        await useData.getState().load();
        await useCmsStore.getState().hydrate();
        initNotifications();
      } finally {
        setBooted(true);
      }
      useCmsStore.getState().refresh();
    })();
  }, []);

  // Refresh CMS whenever the app returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') useCmsStore.getState().refresh();
    });
    return () => sub.remove();
  }, []);

  // Tapping a reminder opens its note.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((res) => {
      const url = res.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('together://note/')) {
        router.push(`/note/${url.split('/').pop()}`);
      }
    });
    return () => sub.remove();
  }, [router]);

  const ready = fontsLoaded && booted;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) router.replace('/onboarding');
    if (onboarded && inOnboarding) router.replace('/');
  }, [ready, onboarded, segments, router]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <LockGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
            <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="expense/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="space/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="voice" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          </Stack>
        </LockGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
