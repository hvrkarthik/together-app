import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '@/theme/tokens';
import { IconButton } from './Button';
import { Text } from './Text';

interface Props {
  title?: string;
  subtitle?: string;
  back?: boolean;
  backLabel: string;
  right?: React.ReactNode;
  large?: boolean;
}

/** Top bar. Large variant is used on tab roots; compact variant on pushed screens. */
export function Header({ title, subtitle, back, backLabel, right, large }: Props) {
  const router = useRouter();
  return (
    <View style={[styles.wrap, large && styles.wrapLarge]}>
      {back || right || !large ? <View style={styles.bar}>
        {back ? <IconButton icon="ArrowLeft" label={backLabel} filled onPress={() => router.back()} /> : null}
        {!large ? (
          <View style={styles.flex}>
            {title ? (
              <Text variant="section" numberOfLines={1}>
                {title}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.flex} />
        )}
        <View style={styles.right}>{right}</View>
      </View> : null}
      {large && title ? (
        <View style={{ paddingTop: 2 }}>
          <Text variant="display">{title}</Text>
          {subtitle ? (
            <Text variant="body" tone="muted" style={{ marginTop: 2 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: space.sm, paddingBottom: space.md },
  wrapLarge: { paddingBottom: space.lg, paddingTop: space.xl },
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.sm },
  flex: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
