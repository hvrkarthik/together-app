import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/cms';
import { CreateSheet } from '@/features/CreateSheet';
import { useUi } from '@/store/ui';
import { colors, fonts, shadow } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

const TABS = [
  { name: 'index', key: 'home', icon: 'House' },
  { name: 'notes', key: 'notes', icon: 'NotebookPen' },
  { name: 'create', key: 'create', icon: 'Plus' },
  { name: 'spaces', key: 'spaces', icon: 'Users' },
  { name: 'tools', key: 'tools', icon: 'LayoutGrid' },
] as const;

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {TABS.map((tab, i) => {
        const focused = state.index === i;
        const label = t(`tabs.${tab.key}`);
        if (tab.key === 'create') {
          return (
            <View key={tab.name} style={styles.centerSlot}>
              <Tap
                accessibilityRole="button"
                accessibilityLabel={label}
                silent
                pressedScale={0.92}
                onPress={() => {
                  haptic.light();
                  useUi.getState().setCreateOpen(true);
                }}
                style={styles.fab}
              >
                <Icon name="Plus" size={26} color={colors.inkInverse} strokeWidth={2.4} />
              </Tap>
            </View>
          );
        }
        return (
          <Tap
            key={tab.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            pressedScale={0.9}
            onPress={() => {
              if (!focused) navigateToTab(state.routes[i].key);
            }}
            style={styles.item}
          >
            <Icon name={tab.icon} size={23} color={focused ? colors.ink : colors.inkFaint} strokeWidth={focused ? 2.2 : 1.8} />
            <Text variant="caption" style={{ color: focused ? colors.ink : colors.inkFaint, fontFamily: focused ? fonts.bodyMedium : fonts.body }}>
              {label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <>
      <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="notes" />
        <Tabs.Screen name="create" />
        <Tabs.Screen name="spaces" />
        <Tabs.Screen name="tools" />
      </Tabs>
      <CreateSheet />
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 9,
  },
  item: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 2 },
  centerSlot: { flex: 1, alignItems: 'center' },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    ...shadow.raised,
  },
});
