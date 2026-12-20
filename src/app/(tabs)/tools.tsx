import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useCmsFlag, useT } from '@/cms';
import { colors, paletteFor, radius, shadow, space } from '@/theme/tokens';
import { Header } from '@/ui/Header';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Badge, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

interface Tool { key: string; icon: string; color: string; route: string; group: 'capture' | 'share' | 'device' }

const TOOLS: Tool[] = [
  { key: 'scanner', icon: 'ScanLine', color: 'blue', route: '/scan', group: 'capture' },
  { key: 'voice', icon: 'Mic', color: 'rose', route: '/voice', group: 'capture' },
  { key: 'expenses', icon: 'Wallet', color: 'amber', route: '/expenses', group: 'capture' },
  { key: 'nearby', icon: 'Radio', color: 'teal', route: '/nearby', group: 'share' },
  { key: 'import', icon: 'Download', color: 'green', route: '/import', group: 'share' },
  { key: 'remote', icon: 'Tv', color: 'slate', route: '/remote', group: 'device' },
  { key: 'nfc', icon: 'Nfc', color: 'blue', route: '/nfc', group: 'device' },
];

export default function ToolsTab() {
  const t = useT();
  const router = useRouter();
  const remoteOn = useCmsFlag('flags.remote');
  const nfcOn = useCmsFlag('flags.nfc');

  const enabled = (k: string) => (k === 'remote' ? remoteOn : k === 'nfc' ? nfcOn : true);

  return (
    <Screen>
      <Header large title={t('tools.title')} subtitle={t('tools.subtitle')} backLabel={t('common.back')} />
      {(['capture', 'share', 'device'] as const).map((group) => (
        <View key={group}>
          <SectionHeader title={t(`tools.groups.${group}`)} />
          <View style={styles.grid}>
            {TOOLS.filter((x) => x.group === group && enabled(x.key)).map((tool) => {
              const p = paletteFor(tool.color);
              const badge = t(`tools.items.${tool.key}.badge`);
              return (
                <Pressable
                  key={tool.key}
                  onPress={() => {
                    haptic.tap();
                    router.push(tool.route as never);
                  }}
                  style={({ pressed }) => [styles.tile, shadow.card, pressed && { backgroundColor: colors.surfaceAlt }]}
                >
                  <View style={[styles.icon, { backgroundColor: p.bg }]}>
                    <Icon name={tool.icon} size={22} color={p.fg} />
                  </View>
                  <Text variant="bodyStrong" style={{ marginTop: space.md }}>
                    {t(`tools.items.${tool.key}.title`)}
                  </Text>
                  <Text variant="small" tone="muted" numberOfLines={2}>
                    {t(`tools.items.${tool.key}.body`)}
                  </Text>
                  {badge ? (
                    <View style={{ marginTop: space.sm }}>
                      <Badge label={badge} tone="warning" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.lg,
  },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
