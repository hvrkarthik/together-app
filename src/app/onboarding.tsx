import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCmsList, useT } from '@/cms';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, radius, shadow, space } from '@/theme/tokens';
import { Rings, Sheen } from '@/ui/Art';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { Field } from '@/ui/Primitives';
import { Text } from '@/ui/Text';

interface Slide { icon: string; color: string; title: string; body: string }

export default function Onboarding() {
  const t = useT();
  const router = useRouter();
  const slides = useCmsList<Slide>('onboarding.slides');
  const set = useSettings((s) => s.set);
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  const [name, setName] = useState('');
  const total = slides.length + 1; // last page asks for a name
  const last = index === total - 1;

  async function finish() {
    await set('myName', name.trim());
    await set('onboarded', true);
    router.replace('/');
  }

  function next() {
    if (last) return finish();
    goTo(index + 1);
  }

  function goTo(i: number) {
    setIndex(i);
    listRef.current?.scrollToOffset({ offset: i * width, animated: true });
  }

  const pages = [...slides, { icon: 'name', color: 'blue', title: '', body: '' }];

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <FlatList
        ref={listRef}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => String(i)}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={32}
        style={{ flex: 1 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index: i }) => {
          const isName = i >= slides.length;
          const p = paletteFor(item.color);
          return (
            <View style={[styles.page, { width, height: height || undefined }]}>
              <View style={[styles.panel, { backgroundColor: isName ? colors.hero : p.bg }]}>
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <Sheen width={width} height={420} tint="#FFFFFF" shade={isName ? colors.accent : p.fg} />
                </View>
                {isName ? (
                  <View style={styles.center}>
                    <Rings size={240} a={colors.ink} b={colors.brand} stroke={5} />
                  </View>
                ) : (
                  <View style={styles.center}>
                    <View style={[styles.sq, styles.sqBack, { backgroundColor: p.solid }]}>
                      <Icon name="Sparkles" size={28} color={p.onSolid} strokeWidth={1.8} />
                    </View>
                    <View style={[styles.sq, styles.sqFront]}>
                      <Icon name={item.icon} size={66} color={p.fg} strokeWidth={1.5} />
                    </View>
                  </View>
                )}
              </View>
              <View style={styles.copy}>
                <Text variant="display">{isName ? t('onboarding.name.title') : item.title}</Text>
                <Text variant="body" tone="muted" style={{ maxWidth: 340 }}>
                  {isName ? t('onboarding.name.body') : item.body}
                </Text>
                {isName ? (
                  <View style={{ marginTop: space.md }}>
                    <Field value={name} onChangeText={setName} placeholder={t('onboarding.name.placeholder')} autoCapitalize="words" returnKeyType="done" onSubmitEditing={finish} />
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      {!last ? (
        <View style={styles.skip}>
          <Button label={t('onboarding.skip')} variant="secondary" small onPress={() => goTo(total - 1)} />
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.progress}>
          {pages.map((_, i) => (
            <View key={i} style={[styles.seg, i <= index && styles.segOn]} />
          ))}
        </View>
        <Button label={last ? t('onboarding.start') : t('onboarding.next')} variant="primary" full onPress={next} />
        {last ? <Text variant="small" tone="faint" center>{t('onboarding.privacy')}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  skip: { position: 'absolute', top: 14, right: space.lg },
  page: { paddingBottom: space.md },
  panel: { flex: 1.15, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden', minHeight: 240 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sq: { width: 146, height: 146, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  sqBack: { position: 'absolute', opacity: 0.22, transform: [{ rotate: '10deg' }, { translateX: 38 }, { translateY: 22 }], alignItems: 'flex-end', justifyContent: 'flex-end', padding: 22 },
  sqFront: { backgroundColor: colors.surface, transform: [{ rotate: '-7deg' }, { translateX: -14 }], ...shadow.raised },
  copy: { flex: 1, paddingHorizontal: space.xl + 4, paddingTop: space.xxl, gap: space.md },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.lg },
  progress: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.borderStrong },
  segOn: { backgroundColor: colors.ink },
});
