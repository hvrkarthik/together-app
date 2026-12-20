import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/cms';
import { CreateSheet } from '@/features/CreateSheet';
import { useUi } from '@/store/ui';
import { colors, radius, shadow } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => {
                  haptic.light();
                  useUi.getState().setCreateOpen(true);
                }}
                style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
              >
                <Icon name="Plus" size={26} color="#fff" strokeWidth={2.4} />
              </Pressable>
            </View>
          );
        }
        return (
          <Pressable
            key={tab.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              haptic.tap();
              if (!focused) navigateToTab(state.routes[i].key);
            }}
            style={styles.item}
          >
            <Icon name={tab.icon} size={22} color={focused ? colors.primary : colors.inkFaint} strokeWidth={focused ? 2.2 : 1.8} />
            <Text variant="caption" style={{ color: focused ? colors.primary : colors.inkFaint, textTransform: 'none', letterSpacing: 0.1 }}>
              {label}
            </Text>
          </Pressable>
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
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 },
  centerSlot: { flex: 1, alignItems: 'center' },
  fab: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    ...shadow.raised,
    shadowColor: colors.primary,
  },
});
