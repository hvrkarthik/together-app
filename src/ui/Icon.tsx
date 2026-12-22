import * as Lucide from 'lucide-react-native';
import React from 'react';

import { colors } from '@/theme/tokens';

export type IconName = keyof typeof Lucide;

interface Props {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Thin wrapper so every screen draws icons the same way (name comes from CMS or code). */
export function Icon({ name, size = 20, color = colors.ink, strokeWidth = 1.9 }: Props) {
  const Cmp = (Lucide as unknown as Record<string, React.ComponentType<any>>)[name] ?? Lucide.Circle;
  return <Cmp size={size} color={color} strokeWidth={strokeWidth * 0.85} />;
}
