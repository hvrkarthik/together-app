import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';

import { colors, type, TypeVariant } from '@/theme/tokens';

type Tone = 'brand' | 'ink' | 'muted' | 'faint' | 'inverse' | 'primary' | 'accent' | 'success' | 'danger' | 'warning';

const toneColor: Record<Tone, string> = {
  ink: colors.ink,
  brand: colors.brand,
  muted: colors.inkMuted,
  faint: colors.inkFaint,
  inverse: colors.inkInverse,
  primary: colors.ink,
  accent: colors.accent,
  success: colors.success,
  danger: colors.danger,
  warning: colors.warning,
};

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  center?: boolean;
  upper?: boolean;
}

export function Text({ variant = 'body', tone = 'ink', center, upper, style, ...rest }: AppTextProps) {
  return (
    <RNText
      {...rest}
      style={[
        type[variant],
        { color: toneColor[tone] },
        center && styles.center,
        upper && styles.upper,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  upper: { textTransform: 'uppercase' },
});
