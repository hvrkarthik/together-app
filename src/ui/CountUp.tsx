import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleProp, TextStyle } from 'react-native';

import { Text } from './Text';
import type { TypeVariant } from '@/theme/tokens';

/** Counts up to `value` once on mount and whenever it changes. Skips motion when reduced motion is on. */
export function CountUp({
  value, format, variant = 'hero', style, tone = 'ink',
}: { value: number; format: (n: number) => string; variant?: TypeVariant; style?: StyleProp<TextStyle>; tone?: 'ink' | 'inverse' | 'brand' }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        setShown(value);
        from.current = value;
        return;
      }
      const start = Date.now();
      const begin = from.current;
      const tick = () => {
        const p = Math.min(1, (Date.now() - start) / 900);
        const eased = 1 - Math.pow(1 - p, 4);
        setShown(Math.round(begin + (value - begin) * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
        else from.current = value;
      };
      tick();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return (
    <Text variant={variant} tone={tone} style={style} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={format(value)}>
      {format(shown)}
    </Text>
  );
}
