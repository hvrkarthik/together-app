import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { authenticate } from '@/lib/auth';
import { useSettings } from '@/store/settings';
import { colors, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { Text } from '@/ui/Text';

const RELOCK_AFTER_MS = 30_000;

/** Covers the app with a biometric prompt when "App lock" is enabled. */
export function LockGate({ children }: { children: React.ReactNode }) {
  const t = useT();
  const appLock = useSettings((s) => s.appLock);
  const [locked, setLocked] = useState(appLock);
  const leftAt = useRef<number | null>(null);
  const busy = useRef(false);

  const unlock = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const ok = await authenticate(t('lock.prompt'), t('common.cancel'));
    busy.current = false;
    if (ok) setLocked(false);
  }, [t]);

  useEffect(() => {
    if (appLock) {
      setLocked(true);
      unlock();
    } else {
      setLocked(false);
    }
  }, [appLock, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background' || s === 'inactive') {
        leftAt.current = leftAt.current ?? Date.now();
      } else if (s === 'active') {
        if (appLock && leftAt.current && Date.now() - leftAt.current > RELOCK_AFTER_MS) {
          setLocked(true);
          unlock();
        }
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [appLock, unlock]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked ? (
        <View style={styles.cover}>
          <View style={styles.badge}>
            <Icon name="Lock" size={30} color={colors.primary} />
          </View>
          <Text variant="title" center>
            {t('lock.title')}
          </Text>
          <Text variant="body" tone="muted" center style={{ maxWidth: 280 }}>
            {t('lock.body')}
          </Text>
          <Button label={t('lock.unlock')} icon="Fingerprint" onPress={unlock} style={{ marginTop: space.lg }} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    padding: space.xxl,
  },
  badge: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
});
