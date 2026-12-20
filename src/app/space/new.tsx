import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import { colors, palette, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Avatar, Chip, Field, IconTile } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

interface Template { key: string; icon: string; color: string; name: string; hint: string }

export default function NewSpace() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ template?: string }>();
  const templates = useCmsList<Template>('spaces.templates');
  const create = useData((s) => s.createSpace);
  const myName = useSettings((s) => s.myName);

  const initial = templates.find((x) => x.key === params.template);
  const [kind, setKind] = useState(initial?.key ?? 'custom');
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? 'blue');
  const [icon, setIcon] = useState(initial?.icon ?? 'Users');
  const [person, setPerson] = useState('');
  const [people, setPeople] = useState<string[]>([]);

  function applyTemplate(tpl: Template) {
    setKind(tpl.key);
    setColor(tpl.color);
    setIcon(tpl.icon);
    if (!name || templates.some((x) => x.name === name)) setName(tpl.name);
  }

  function addPerson() {
    const n = person.trim();
    if (!n) return;
    setPeople((p) => [...p, n]);
    setPerson('');
  }

  async function submit() {
    const id = await create({ name: name.trim(), kind, color, icon, myName: myName || t('spaces.me'), others: people });
    router.replace(`/space/${id}`);
  }

  return (
    <Screen keyboard footer={<View style={styles.footer}><Button label={t('spaces.create')} full disabled={!name.trim()} onPress={submit} /></View>}>
      <Header title={t('spaces.new')} back backLabel={t('common.back')} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ flexGrow: 0, marginBottom: space.lg, marginHorizontal: -space.xl }}>
        <View style={{ width: space.xl - space.sm }} />
        {templates.map((tpl) => (
          <Chip key={tpl.key} label={tpl.name} icon={tpl.icon} selected={kind === tpl.key} onPress={() => applyTemplate(tpl)} />
        ))}
        <View style={{ width: space.xl - space.sm }} />
      </ScrollView>

      <View style={{ gap: space.xl }}>
        <Field label={t('spaces.form.name')} value={name} onChangeText={setName} placeholder={t('spaces.form.namePlaceholder')} autoCapitalize="words" maxLength={40} />

        <View style={{ gap: 8 }}>
          <Text variant="smallStrong" tone="muted">{t('spaces.form.color')}</Text>
          <View style={styles.swatches}>
            {palette.map((c) => (
              <Pressable key={c.key} onPress={() => setColor(c.key)} accessibilityLabel={c.key} style={[styles.swatch, { backgroundColor: c.bg, borderColor: color === c.key ? c.fg : 'transparent' }]}>
                <IconTile name={color === c.key ? 'Check' : icon} color={c.key} size={28} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="smallStrong" tone="muted">{t('spaces.form.people')}</Text>
          <View style={styles.personRow}>
            <Avatar name={myName || t('spaces.me')} size={34} />
            <Text variant="body" style={{ flex: 1 }}>{myName || t('spaces.me')} <Text variant="small" tone="faint">({t('spaces.you')})</Text></Text>
          </View>
          {people.map((p, i) => (
            <View key={`${p}${i}`} style={styles.personRow}>
              <Avatar name={p} size={34} />
              <Text variant="body" style={{ flex: 1 }}>{p}</Text>
              <Pressable hitSlop={10} onPress={() => setPeople((x) => x.filter((_, j) => j !== i))} accessibilityLabel={t('common.remove')}>
                <Icon name="X" size={18} color={colors.inkFaint} />
              </Pressable>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Field value={person} onChangeText={setPerson} placeholder={t('spaces.form.addPerson')} autoCapitalize="words" onSubmitEditing={addPerson} returnKeyType="done" />
            </View>
            <Button label={t('common.add')} variant="soft" onPress={addPerson} disabled={!person.trim()} />
          </View>
          <Text variant="small" tone="faint">{t('spaces.form.peopleHint')}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: space.xl, paddingTop: space.md, backgroundColor: colors.bg },
  swatches: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  swatch: { padding: 6, borderRadius: 18, borderWidth: 2 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: 14, padding: space.sm + 2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
