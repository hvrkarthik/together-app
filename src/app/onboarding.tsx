import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCmsList, useT } from '@/cms';
import { useSettings } from '@/store/settings';
import { colors, paletteFor, radius, space } from '@/theme/tokens';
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
    <SafeAreaView style={styles.root}>
      <View style={styles.skip}>
        {!last ? <Button label={t('onboarding.skip')} variant="ghost" small onPress={() => goTo(total - 1)} /> : null}
      </View>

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
        renderItem={({ item, index: i }) => (
          <View style={[styles.page, { width, height: height || undefined }]}>
            {i < slides.length ? (
              <>
                <View style={[styles.art, { backgroundColor: paletteFor(item.color).bg }]}>
                  <View style={[styles.artInner, { backgroundColor: colors.surface }]}>
                    <Icon name={item.icon} size={54} color={paletteFor(item.color).fg} strokeWidth={1.6} />
                  </View>
                </View>
                <Text variant="display" center>
                  {item.title}
                </Text>
                <Text variant="body" tone="muted" center style={{ maxWidth: 320 }}>
                  {item.body}
                </Text>
              </>
            ) : (
              <>
                <View style={[styles.art, { backgroundColor: colors.primarySoft }]}>
                  <View style={styles.artInner}>
                    <Icon name="HandHeart" size={54} color={colors.primary} strokeWidth={1.6} />
                  </View>
                </View>
                <Text variant="display" center>
                  {t('onboarding.name.title')}
                </Text>
                <Text variant="body" tone="muted" center style={{ maxWidth: 320 }}>
                  {t('onboarding.name.body')}
                </Text>
                <View style={{ alignSelf: 'stretch', marginTop: space.lg, paddingHorizontal: space.xl }}>
                  <Field value={name} onChangeText={setName} placeholder={t('onboarding.name.placeholder')} autoCapitalize="words" returnKeyType="done" onSubmitEditing={finish} />
                </View>
              </>
            )}
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {pages.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button label={last ? t('onboarding.start') : t('onboarding.next')} full onPress={next} />
        {last ? <Text variant="small" tone="faint" center>{t('onboarding.privacy')}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  skip: { height: 46, alignItems: 'flex-end', paddingHorizontal: space.lg, justifyContent: 'center' },
  page: { alignItems: 'center', justifyContent: 'center', gap: space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl },
  art: { width: 188, height: 188, borderRadius: 56, alignItems: 'center', justifyContent: 'center', marginBottom: space.xl },
  artInner: { width: 112, height: 112, borderRadius: 36, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.borderStrong },
  dotActive: { width: 22, backgroundColor: colors.primary },
});
