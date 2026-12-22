import React from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { colors, fonts, paletteFor, radius, shadow, space, type } from '@/theme/tokens';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { Text } from './Text';

/** True inside a white Card, so quiet controls placed there pick the grey fill. */
export const OnGreyContext = React.createContext(false);

/** A white surface lifted off the canvas. Grouped rows sit inside one. */
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flat?: boolean }) {
  const body = <OnGreyContext.Provider value>{children}</OnGreyContext.Provider>;
  if (!onPress) return <View style={[styles.card, style]}>{body}</View>;
  return (
    <Tap onPress={onPress} pressedScale={0.985} style={[styles.card, style]}>
      {body}
    </Tap>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: string }) {
  const onCard = React.useContext(OnGreyContext);
  return (
    <Tap
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      pressedScale={0.94}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.ink }
          : onCard
            ? { backgroundColor: colors.surfaceAlt }
            : { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.borderStrong },
      ]}
    >
      {icon ? <Icon name={icon} size={15} color={selected ? colors.inkInverse : colors.ink} /> : null}
      <Text variant="smallStrong" style={{ color: selected ? colors.inkInverse : colors.ink }}>
        {label}
      </Text>
    </Tap>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="section">{title}</Text>
      {action ? (
        <Tap onPress={onAction} hitSlop={10} pressedScale={0.94} style={styles.sectionAction}>
          <Text variant="smallStrong" tone="muted">
            {action}
          </Text>
          <Icon name="ChevronRight" size={15} color={colors.inkFaint} strokeWidth={2} />
        </Tap>
      ) : null}
    </View>
  );
}

/** Round icon holder: a soft tint of the colour by default, filled when solid. */
export function IconTile({ name, color = 'slate', size = 40, solid }: { name: string; color?: string; size?: number; solid?: boolean }) {
  const p = paletteFor(color);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size / 2, backgroundColor: solid ? p.solid : p.bg }]}>
      <Icon name={name} size={size * 0.46} color={solid ? p.onSolid : p.fg} strokeWidth={1.9} />
    </View>
  );
}

export function Avatar({ name, size = 32, color, ring }: { name: string; size?: number; color?: string; ring?: string }) {
  const seed = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const keys = ['blue', 'rose', 'amber', 'green', 'teal', 'slate'];
  const p = paletteFor(color ?? keys[seed % keys.length]);
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: p.bg },
        ring ? { borderWidth: 2, borderColor: ring } : null,
      ]}
    >
      <Text style={{ color: p.fg, fontFamily: fonts.bodyMedium, fontSize: size * 0.4 }}>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function Row({
  icon, color, title, subtitle, trailing, onPress, danger, last, flat, solid,
}: { icon?: string; color?: string; title: string; subtitle?: string; trailing?: React.ReactNode; onPress?: () => void; danger?: boolean; last?: boolean; flat?: boolean; solid?: boolean }) {
  return (
    <View style={!last ? styles.rowWrap : undefined}>
      <Tap disabled={!onPress} onPress={onPress} pressedScale={0.99} style={[styles.row, flat && { paddingHorizontal: 0 }]}>
        {icon ? <IconTile name={icon} color={danger ? 'rose' : color} solid={solid} size={40} /> : null}
        <View style={styles.rowText}>
          <Text variant="heading" numberOfLines={1} tone={danger ? 'danger' : 'ink'}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" tone="muted" numberOfLines={1} style={{ marginTop: 1 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {trailing ?? (onPress ? <Icon name="ChevronRight" size={17} color={colors.inkFaint} strokeWidth={2} /> : null)}
      </Tap>
      {!last ? <View style={[styles.divider, { marginLeft: icon ? 40 + space.md : 0 }]} /> : null}
    </View>
  );
}

export function Field({ label, error, style, ...rest }: TextInputProps & { label?: string; error?: string }) {
  const [focus, setFocus] = React.useState(false);
  const onCard = React.useContext(OnGreyContext);
  return (
    <View style={{ gap: 7 }}>
      {label ? (
        <Text variant="smallStrong" tone="muted">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.inkFaint}
        selectionColor={colors.ink}
        {...rest}
        onFocus={(e) => {
          setFocus(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          onCard ? { backgroundColor: colors.surfaceAlt, borderColor: 'transparent' } : null,
          focus && styles.inputFocus,
          !!error && { borderColor: colors.danger },
          rest.multiline && { minHeight: 108, textAlignVertical: 'top', paddingTop: 14 },
          style,
        ]}
      />
      {error ? (
        <Text variant="small" tone="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Checkbox({ checked, onChange, color = colors.ink }: { checked: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      hitSlop={10}
      silent
      pressedScale={0.85}
      onPress={() => {
        haptic.light();
        onChange(!checked);
      }}
      style={[styles.checkbox, checked ? { backgroundColor: color, borderColor: color } : { borderColor: colors.borderStrong }]}
    >
      {checked ? <Icon name="Check" size={14} color={color === colors.brand ? colors.ink : '#fff'} strokeWidth={3} /> : null}
    </Tap>
  );
}

export function EmptyState({
  icon, title, body, action,
}: { icon: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyArt}>
        <Icon name={icon} size={26} color={colors.ink} strokeWidth={1.6} />
      </View>
      <Text variant="title" center>
        {title}
      </Text>
      <Text variant="body" tone="muted" center style={{ maxWidth: 290 }}>
        {body}
      </Text>
      {action ? <View style={{ marginTop: space.lg }}>{action}</View> : null}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'warning' | 'danger' | 'muted' | 'brand' }) {
  const map = {
    primary: [colors.brandSoft, colors.accent],
    brand: [colors.brandSoft, colors.accent],
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    muted: [colors.surfaceAlt, colors.inkMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="caption" style={{ color: fg }}>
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
    ...shadow.card,
  },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 15, borderRadius: radius.pill },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.md },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  rowWrap: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 13, paddingHorizontal: space.lg },
  rowText: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  input: {
    ...type.body,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 15,
    height: 52,
  },
  inputFocus: { borderColor: colors.ink, backgroundColor: colors.surface },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl, paddingHorizontal: space.xl },
  emptyArt: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  badge: { paddingHorizontal: 9, paddingVertical: 3.5, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
