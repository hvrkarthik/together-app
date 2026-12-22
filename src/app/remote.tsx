import { IrBlaster } from '@/lib/irBlaster';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { IrKey, BRANDS, signalFor, supportsKey } from '@/lib/ir';
import { kvGet, kvSet } from '@/db/kv';
import { colors, radius, shadow, space } from '@/theme/tokens';
import { Header } from '@/ui/Header';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Badge, Card, Chip } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

function Key({ icon, label, onPress, disabled, size = 56, tone = 'plain' }: { icon: string; label: string; onPress: () => void; disabled?: boolean; size?: number; tone?: 'plain' | 'power' | 'ok' }) {
  return (
    <Pressable
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        shadow.card,
        { width: size, height: size, borderRadius: size / 2 },
        tone === 'power' && { backgroundColor: colors.danger },
        tone === 'ok' && { backgroundColor: colors.brand },
        pressed && { transform: [{ scale: 0.94 }], opacity: 0.85 },
        disabled && { opacity: 0.35 },
      ]}
    >
      <Icon name={icon} size={size * 0.38} color={tone === 'plain' || tone === 'ok' ? colors.ink : '#fff'} strokeWidth={2.2} />
    </Pressable>
  );
}

export default function Remote() {
  const t = useT();
  const [brand, setBrand] = useState('samsung');
  const [available, setAvailable] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    setAvailable(IrBlaster.isAvailable());
    kvGet('remote.brand').then((b) => b && setBrand(b));
  }, []);

  async function send(key: IrKey) {
    haptic.light();
    const sig = signalFor(brand, key);
    if (!sig || !available) return;
    try {
      await IrBlaster.transmit(sig.frequency, sig.pattern);
      setFlash(key);
      setTimeout(() => setFlash((k) => (k === key ? null : k)), 180);
    } catch {
      /* emitter busy - ignore */
    }
  }

  const K = (key: IrKey, icon: string, extra: { size?: number; tone?: 'plain' | 'power' | 'ok' } = {}) => (
    <Key icon={icon} label={t(`remote.keys.${key}`)} disabled={!available || !supportsKey(brand, key)} onPress={() => send(key)} {...extra} />
  );

  return (
    <Screen>
      <Header title={t('remote.title')} back backLabel={t('common.back')} right={<Badge label={t('remote.beta')} tone="warning" />} />

      {!available ? (
        <Card style={{ gap: space.sm, marginBottom: space.lg }}>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Icon name="CircleAlert" size={18} color={colors.warning} />
            <Text variant="bodyStrong">{t('remote.noEmitter.title')}</Text>
          </View>
          <Text variant="body" tone="muted">{t('remote.noEmitter.body')}</Text>
        </Card>
      ) : null}

      <Text variant="smallStrong" tone="muted" style={{ marginBottom: 8 }}>{t('remote.brand')}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.xl }}>
        {BRANDS.map((b) => (
          <Chip key={b.id} label={t(`remote.brands.${b.id}`)} selected={brand === b.id} onPress={() => { setBrand(b.id); kvSet('remote.brand', b.id); }} />
        ))}
      </View>

      <View style={styles.pad}>
        <View style={styles.row}>
          {K('power', 'Power', { tone: 'power' })}
          {K('source', 'LogIn')}
          {K('mute', 'VolumeX')}
        </View>

        <View style={styles.dpadWrap}>
          <View style={styles.dpad}>
            <View style={styles.dpadTop}>{K('up', 'ChevronUp', { size: 52 })}</View>
            <View style={styles.dpadMid}>
              {K('left', 'ChevronLeft', { size: 52 })}
              {K('ok', 'Check', { size: 64, tone: 'ok' })}
              {K('right', 'ChevronRight', { size: 52 })}
            </View>
            <View style={styles.dpadTop}>{K('down', 'ChevronDown', { size: 52 })}</View>
          </View>
        </View>

        <View style={styles.row}>
          {K('back', 'Undo2')}
          {K('home', 'House')}
          {K('menu', 'Menu')}
        </View>

        <View style={[styles.row, { marginTop: space.xl, alignItems: 'flex-start' }]}>
          <View style={styles.rocker}>
            {K('volUp', 'Plus', { size: 52 })}
            <Text variant="caption" tone="muted">{t('remote.vol')}</Text>
            {K('volDown', 'Minus', { size: 52 })}
          </View>
          <View style={styles.rocker}>
            {K('chUp', 'ChevronUp', { size: 52 })}
            <Text variant="caption" tone="muted">{t('remote.ch')}</Text>
            {K('chDown', 'ChevronDown', { size: 52 })}
          </View>
        </View>
      </View>

      <Text variant="small" tone="faint" center style={{ marginTop: space.xl }}>
        {flash ? t(`remote.keys.${flash}`) : t('remote.note')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { alignItems: 'center', gap: space.xl },
  row: { flexDirection: 'row', justifyContent: 'space-evenly', alignSelf: 'stretch', alignItems: 'center' },
  key: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  dpadWrap: { padding: space.lg, borderRadius: 150, backgroundColor: colors.surfaceAlt },
  dpad: { alignItems: 'center', gap: 6 },
  dpadTop: { alignItems: 'center' },
  dpadMid: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rocker: { alignItems: 'center', gap: 8, backgroundColor: colors.surfaceAlt, borderRadius: radius.xl + 8, paddingVertical: 10, paddingHorizontal: 8 },
});
