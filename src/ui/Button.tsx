import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { colors, shadow } from '@/theme/tokens';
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
  primary: colors.ink,
  dark: colors.ink,
  brand: colors.brand,
  secondary: colors.surface,
  ghost: 'transparent',
  danger: colors.dangerSoft,
  soft: colors.surfaceAlt,
};
const fg: Record<Variant, string> = {
  primary: colors.inkInverse,
  dark: colors.inkInverse,
  brand: colors.ink,
  secondary: colors.ink,
  ghost: colors.ink,
  danger: colors.danger,
  soft: colors.ink,
};

/**
 * One button shape throughout: a full pill with a medium label and an optional
 * leading icon. Primary is ink, everything else stays quiet, so each screen has
 * a single obvious action.
 */
export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, small, full, style }: Props) {
  const inactive = disabled || loading;
  const onCard = React.useContext(OnGreyContext);
  const h = small ? 38 : 52;
  const face = variant === 'secondary' && onCard ? colors.surfaceAlt : bg[variant];
  const outlined = variant === 'secondary' && !onCard;

  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={inactive}
      onPress={onPress}
      pressedScale={small ? 0.94 : 0.975}
      style={[
        styles.base,
        { height: h, borderRadius: h / 2, paddingHorizontal: small ? 16 : 26, backgroundColor: face },
        outlined && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.borderStrong },
        variant === 'primary' && !inactive && shadow.card,
        full && styles.full,
        inactive && { opacity: 0.38 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} size="small" />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={small ? 15 : 18} color={fg[variant]} strokeWidth={2} /> : null}
          <Text variant={small ? 'smallStrong' : 'heading'} numberOfLines={1} style={{ color: fg[variant] }}>
            {label}
          </Text>
        </View>
      )}
    </Tap>
  );
}

export function IconButton({
  icon, onPress, label, tone = 'ink', filled, size = 40, inverse,
}: { icon: string; onPress?: () => void; label: string; tone?: 'ink' | 'primary' | 'danger'; filled?: boolean; size?: number; inverse?: boolean }) {
  const onCard = React.useContext(OnGreyContext);
  const color = inverse ? colors.inkInverse : tone === 'danger' ? colors.danger : colors.ink;
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      pressedScale={0.9}
      style={[
        styles.iconBtn,
        { width: size, height: size, borderRadius: size / 2 },
        filled && {
          backgroundColor: inverse ? 'rgba(255,255,255,0.18)' : onCard ? colors.surfaceAlt : colors.surface,
          borderWidth: !inverse && !onCard ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
        },
      ]}
    >
      <Icon name={icon} size={19} color={color} strokeWidth={1.9} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
});
