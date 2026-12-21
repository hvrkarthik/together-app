import React from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { colors, fonts, paletteFor, radius, space, type } from '@/theme/tokens';
import { Rings } from './Art';
import { haptic } from './haptics';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { Text } from './Text';

/** True inside a grey Card, so controls placed there switch to white and stay visible. */
export const OnGreyContext = React.createContext(false);

/** Flat grey surface. Grouped lists sit inside it with hairline dividers. */
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flat?: boolean }) {
  if (!onPress) {
    return (
      <View style={[styles.card, style]}>
        <OnGreyContext.Provider value>{children}</OnGreyContext.Provider>
      </View>
    );
  }
  return (
    <Tap onPress={onPress} pressedScale={0.985} style={[styles.card, style]}>
      <OnGreyContext.Provider value>{children}</OnGreyContext.Provider>
    </Tap>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: string }) {
  const onGrey = React.useContext(OnGreyContext);
  return (
    <Tap
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      pressedScale={0.94}
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff, !selected && onGrey && { backgroundColor: colors.surface }]}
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
        <Tap onPress={onAction} hitSlop={8} pressedScale={0.94} style={styles.sectionAction}>
          <Text variant="smallStrong">{action}</Text>
        </Tap>
      ) : null}
    </View>
  );
}

/** Round icon holder. Neutral by default; `solid` fills with the colour's brand tone. */
export function IconTile({ name, color = 'slate', size = 40, solid }: { name: string; color?: string; size?: number; solid?: boolean }) {
  const p = paletteFor(color);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size / 2, backgroundColor: solid ? p.solid : colors.surfaceAlt }]}>
      <Icon name={name} size={size * 0.48} color={solid ? p.onSolid : colors.ink} strokeWidth={2} />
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
        { width: size, height: size, borderRadius: size / 2, backgroundColor: p.solid },
        ring ? { borderWidth: 2, borderColor: ring } : null,
      ]}
    >
      <Text style={{ color: p.onSolid, fontFamily: fonts.bodySemi, fontSize: size * 0.4 }}>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function Row({
  icon, color, title, subtitle, trailing, onPress, danger, last, flat, solid,
}: { icon?: string; color?: string; title: string; subtitle?: string; trailing?: React.ReactNode; onPress?: () => void; danger?: boolean; last?: boolean; flat?: boolean; solid?: boolean }) {
  return (
    <Tap disabled={!onPress} onPress={onPress} pressedScale={0.99} style={[styles.row, flat && { paddingHorizontal: 0 }, !last && styles.rowDivider]}>
      {icon ? <IconTile name={icon} color={danger ? 'rose' : color} solid={solid} size={44} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="heading" tone={danger ? 'danger' : 'ink'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Icon name="ChevronRight" size={18} color={colors.inkFaint} /> : null)}
    </Tap>
  );
}

export function Field({ label, error, style, ...rest }: TextInputProps & { label?: string; error?: string }) {
  const [focus, setFocus] = React.useState(false);
  const onGrey = React.useContext(OnGreyContext);
  return (
    <View style={{ gap: 8 }}>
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
          onGrey && { backgroundColor: colors.surface },
          focus && styles.inputFocus,
          !!error && { borderColor: colors.danger },
          rest.multiline && { minHeight: 104, textAlignVertical: 'top', paddingTop: 14 },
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
      style={[styles.checkbox, checked ? { backgroundColor: color, borderColor: color } : { borderColor: '#B9B9B5' }]}
    >
      {checked ? <Icon name="Check" size={15} color={color === colors.brand ? '#000' : '#fff'} strokeWidth={3.2} /> : null}
    </Tap>
  );
}

export function EmptyState({
  icon, title, body, action,
}: { icon: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyArt}>
        <Rings size={132} />
        <View style={styles.emptyIcon}>
          <Icon name={icon} size={22} color={colors.ink} strokeWidth={2.2} />
        </View>
      </View>
      <Text variant="section" center>
        {title}
      </Text>
      <Text variant="body" tone="muted" center style={{ maxWidth: 290 }}>
        {body}
      </Text>
      {action ? <View style={{ marginTop: space.md }}>{action}</View> : null}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'warning' | 'danger' | 'muted' | 'brand' }) {
  const map = {
    primary: [colors.ink, colors.inkInverse],
    brand: [colors.brand, colors.ink],
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    muted: [colors.surfaceAlt, colors.inkMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="caption" style={{ color: fg, fontFamily: fonts.bodySemi }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: space.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: radius.pill },
  chipOn: { backgroundColor: colors.ink },
  chipOff: { backgroundColor: colors.surfaceAlt },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxxl, marginBottom: space.md },
  sectionAction: { backgroundColor: colors.surfaceAlt, paddingHorizontal: 12, height: 30, borderRadius: radius.pill, justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 14, paddingHorizontal: space.lg },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderStrong },
  input: {
    ...type.body,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 54,
  },
  inputFocus: { borderColor: colors.ink, backgroundColor: colors.surface },
  checkbox: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl * 1.2, paddingHorizontal: space.xl },
  emptyArt: { marginBottom: space.md, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.ink },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
