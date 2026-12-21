import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { OnGreyContext } from './Primitives';
import { Tap } from './Tap';
import { Text } from './Text';

type Variant = 'primary' | 'brand' | 'dark' | 'secondary' | 'ghost' | 'danger' | 'soft';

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
  primary: colors.brand,
  dark: colors.ink,
  brand: colors.brand,
  secondary: colors.surfaceAlt,
  ghost: 'transparent',
  danger: colors.dangerSoft,
  soft: colors.surfaceAlt,
};
const fg: Record<Variant, string> = {
  primary: colors.ink,
  dark: colors.inkInverse,
  brand: colors.ink,
  secondary: colors.ink,
  ghost: colors.ink,
  danger: colors.danger,
  soft: colors.ink,
};
/** The solid "lip" under tactile buttons (primary and brand) */
const edge: Partial<Record<Variant, string>> = { primary: colors.brandLip, brand: colors.brandLip, dark: '#6A6E78' };
const LIP = 4;

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, full, style }: Props) {
  const inactive = disabled || loading;
  const onGrey = React.useContext(OnGreyContext);
  const [down, setDown] = useState(false);
  const h = small ? 40 : 54;
  const content = loading ? (
    <ActivityIndicator color={fg[variant]} />
  ) : (
    <View style={styles.row}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg[variant]} strokeWidth={2.2} /> : null}
      <Text variant={small ? 'smallStrong' : 'heading'} numberOfLines={1} style={{ color: fg[variant] }}>
        {label}
      </Text>
    </View>
  );

  const lip = edge[variant];
  if (lip && !small) {
    // Tactile button: face sits on a solid edge and drops onto it when pressed.
    return (
      <View style={[styles.lipWrap, { paddingBottom: LIP, backgroundColor: lip }, full && styles.full, inactive && { opacity: 0.4 }, style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          disabled={inactive}
          onPressIn={() => setDown(true)}
          onPressOut={() => setDown(false)}
          onPress={() => {
            haptic.tap();
            onPress?.();
          }}
          style={[styles.face, { height: h, backgroundColor: bg[variant], transform: [{ translateY: down ? LIP - 1 : 0 }] }]}
        >
          {content}
        </Pressable>
      </View>
    );
  }

  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.base,
        { height: h, paddingHorizontal: small ? 16 : 24, backgroundColor: onGrey && (variant === 'secondary' || variant === 'soft') ? colors.surface : bg[variant] },
        small && { borderRadius: radius.pill },
        full && styles.full,
        inactive && { opacity: 0.4 },
        style,
      ]}
    >
      {content}
    </Tap>
  );
}

export function IconButton({
  icon, onPress, label, tone = 'ink', filled, size = 42, inverse,
}: { icon: string; onPress?: () => void; label: string; tone?: 'ink' | 'primary' | 'danger'; filled?: boolean; size?: number; inverse?: boolean }) {
  const color = inverse ? colors.inkInverse : tone === 'danger' ? colors.danger : colors.ink;
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      pressedScale={0.9}
      style={[
        styles.iconBtn,
        { width: size, height: size, borderRadius: size / 2 },
        filled && { backgroundColor: inverse ? 'rgba(255,255,255,0.16)' : colors.surfaceAlt },
      ]}
    >
      <Icon name={icon} size={20} color={color} strokeWidth={2} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  lipWrap: { borderRadius: radius.md, overflow: 'hidden', alignSelf: 'flex-start' },
  face: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
});
