import React from 'react';
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  /** which safe-area edges to pad (tabs screens leave bottom to the tab bar) */
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
  footer?: React.ReactNode;
}

export function Screen({ children, scroll = true, edges = ['top'], padded = true, contentStyle, keyboard, footer }: Props) {
  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[padded && styles.padded, styles.grow, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, padded && styles.padded, contentStyle]}>{children}</View>
  );
  const inner = (
    <>
      {body}
      {footer}
    </>
  );
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  padded: { paddingHorizontal: space.xl, paddingBottom: space.xxxl },
});
