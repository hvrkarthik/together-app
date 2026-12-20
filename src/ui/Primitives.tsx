import React from 'react';
import { Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { colors, fonts, paletteFor, radius, shadow, space, type } from '@/theme/tokens';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { Text } from './Text';

export function Card({ children, style, onPress, flat }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flat?: boolean }) {
  const content = [styles.card, !flat && shadow.card, style];
  if (!onPress) return <View style={content}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [content, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {children}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
    >
      {icon ? <Icon name={icon} size={15} color={selected ? colors.inkInverse : colors.inkMuted} /> : null}
      <Text variant="smallStrong" style={{ color: selected ? colors.inkInverse : colors.inkMuted }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="heading">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text variant="smallStrong" tone="primary">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconTile({ name, color = 'blue', size = 40 }: { name: string; color?: string; size?: number }) {
  const p = paletteFor(color);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: p.bg }]}>
      <Icon name={name} size={size * 0.5} color={p.fg} />
    </View>
  );
}

export function Avatar({ name, size = 32, color }: { name: string; size?: number; color?: string }) {
  const seed = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const keys = ['blue', 'green', 'amber', 'rose', 'teal', 'slate'];
  const p = paletteFor(color ?? keys[seed % keys.length]);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: p.bg }]}>
      <Text style={{ color: p.fg, fontFamily: fonts.bodySemi, fontSize: size * 0.4 }}>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function Row({
  icon, color, title, subtitle, trailing, onPress, danger, last,
}: { icon?: string; color?: string; title: string; subtitle?: string; trailing?: React.ReactNode; onPress?: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {icon ? <IconTile name={icon} color={danger ? 'rose' : color} size={36} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" tone={danger ? 'danger' : 'ink'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Icon name="ChevronRight" size={18} color={colors.inkFaint} /> : null)}
    </Pressable>
  );
}

export function Field({ label, error, style, ...rest }: TextInputProps & { label?: string; error?: string }) {
  const [focus, setFocus] = React.useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text variant="smallStrong" tone="muted">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.inkFaint}
        {...rest}
        onFocus={(e) => {
          setFocus(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          rest.onBlur?.(e);
        }}
        style={[styles.input, focus && styles.inputFocus, !!error && { borderColor: colors.danger }, rest.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }, style]}
      />
      {error ? (
        <Text variant="small" tone="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Checkbox({ checked, onChange, color = colors.primary }: { checked: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={10}
      onPress={() => {
        haptic.light();
        onChange(!checked);
      }}
      style={[styles.checkbox, checked ? { backgroundColor: color, borderColor: color } : { borderColor: colors.borderStrong }]}
    >
      {checked ? <Icon name="Check" size={14} color="#fff" strokeWidth={3} /> : null}
    </Pressable>
  );
}

export function EmptyState({
  icon, title, body, action,
}: { icon: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={26} color={colors.primary} />
      </View>
      <Text variant="heading" center>
        {title}
      </Text>
      <Text variant="body" tone="muted" center style={{ maxWidth: 280 }}>
        {body}
      </Text>
      {action}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'warning' | 'danger' | 'muted' }) {
  const map = {
    primary: [colors.primarySoft, colors.primary],
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    muted: [colors.surfaceAlt, colors.inkMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="caption" style={{ color: fg }} upper>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: radius.pill },
  chipOn: { backgroundColor: colors.ink },
  chipOff: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.borderStrong },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.md },
  tile: { alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12, paddingHorizontal: space.lg },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  input: {
    ...type.body,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 50,
  },
  inputFocus: { borderColor: colors.primary, backgroundColor: '#fff' },
  checkbox: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl * 1.4, paddingHorizontal: space.xl },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
