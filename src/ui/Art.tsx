import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Rect, Path } from 'react-native-svg';

/** Two overlapping rings: the Together mark, reused as a quiet motif. */
export function Rings({ size = 120, a = '#FFC21A', b = '#000000', opacity = 1, outline }: { size?: number; a?: string; b?: string; opacity?: number; outline?: boolean }) {
  return (
    <Svg width={size} height={size * 0.62} viewBox="0 0 200 124" opacity={opacity}>
      {outline ? <Circle cx="68" cy="62" r="49" fill="none" stroke={a} strokeWidth="10" /> : <Circle cx="68" cy="62" r="54" fill={a} />}
      <Circle cx="132" cy="62" r="54" fill="none" stroke={b} strokeWidth="10" />
    </Svg>
  );
}

/** Big faded rings for the corner of a coloured card. */
export function CardArt({ color, size = 220 }: { color: string; size?: number }) {
  // viewBox is padded so the thick ring is never clipped by the SVG's own bounds
  const m = (size * 40) / 220;
  return (
    <View style={{ margin: -m }}>
      <Svg width={size + 2 * m} height={size + 2 * m} viewBox="-40 -40 300 300">
        <Circle cx="150" cy="70" r="92" fill="none" stroke={color} strokeWidth="22" opacity={0.16} />
        <Circle cx="190" cy="150" r="60" fill={color} opacity={0.12} />
      </Svg>
    </View>
  );
}

/** Dotted grid texture used on the dark hero card. */
export function DotGrid({ width, height, color = '#FFFFFF', opacity = 0.09 }: { width: number; height: number; color?: string; opacity?: number }) {
  const gap = 16;
  const dots: React.ReactNode[] = [];
  for (let x = gap / 2; x < width; x += gap) {
    for (let y = gap / 2; y < height; y += gap) {
      dots.push(<Circle key={`${x}-${y}`} cx={x} cy={y} r={1.2} fill={color} />);
    }
  }
  return (
    <Svg width={width} height={height} opacity={opacity}>
      {dots}
    </Svg>
  );
}

/** Small circular progress used on checklists. */
export function ProgressRing({ progress, size = 28, color = '#000', track = '#E4E4E1', stroke = 3.5 }: { progress: number; size?: number; color?: string; track?: string; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={`${c * Math.max(0, Math.min(1, progress))} ${c}`}
        strokeLinecap="round"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

export { Svg, Circle, Rect, Path };
