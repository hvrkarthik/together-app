import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}

const bg: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.surface,
  ghost: 'transparent',
  danger: colors.dangerSoft,
  soft: colors.primarySoft,
};
const fg: Record<Variant, string> = {
  primary: colors.inkInverse,
  secondary: colors.ink,
  ghost: colors.primary,
  danger: colors.danger,
  soft: colors.primary,
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, full, style }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={inactive}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        small ? styles.small : styles.regular,
        { backgroundColor: bg[variant] },
        variant === 'secondary' && styles.outlined,
        full && styles.full,
        pressed && !inactive && { opacity: 0.86, transform: [{ scale: 0.985 }] },
        inactive && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg[variant]} /> : null}
          <Text variant={small ? 'smallStrong' : 'bodyStrong'} style={{ color: fg[variant] }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon, onPress, label, tone = 'ink', filled, size = 40,
}: { icon: string; onPress?: () => void; label: string; tone?: 'ink' | 'primary' | 'danger'; filled?: boolean; size?: number }) {
  const color = tone === 'primary' ? colors.primary : tone === 'danger' ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.iconBtn,
        { width: size, height: size, borderRadius: size / 2 },
        filled && { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
        pressed && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <Icon name={icon} size={20} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  regular: { height: 50, paddingHorizontal: 22 },
  small: { height: 38, paddingHorizontal: 14, borderRadius: radius.sm + 2 },
  outlined: { borderWidth: 1, borderColor: colors.borderStrong },
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
});
