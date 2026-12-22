import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

let seq = 0;
const nextId = () => `tg${(seq += 1)}`;

/** Two linked rings: the Together mark. Drawn as hairlines so it stays quiet. */
export function Rings({ size = 120, a = '#17181C', b = '#FFB300', opacity = 1, stroke = 6 }: { size?: number; a?: string; b?: string; opacity?: number; stroke?: number }) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 200 128" opacity={opacity}>
      <Circle cx="74" cy="64" r="54" fill="none" stroke={a} strokeWidth={stroke} />
      <Circle cx="126" cy="64" r="54" fill="none" stroke={b} strokeWidth={stroke} />
    </Svg>
  );
}

/**
 * A soft diagonal wash plus a light bloom in one corner. Laid over a tinted
 * surface it gives the card depth without any texture or clip-art.
 */
export function Sheen({ width, height, tint = '#FFFFFF', shade = '#000000' }: { width: number; height: number; tint?: string; shade?: string }) {
  const g = React.useMemo(nextId, []);
  return (
    <Svg width={width} height={height}>
      <Defs>
        <RadialGradient id={`${g}a`} cx="78%" cy="12%" r="78%">
          <Stop offset="0" stopColor={tint} stopOpacity="0.72" />
          <Stop offset="1" stopColor={tint} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`${g}b`} x1="0" y1="0" x2="0.35" y2="1">
          <Stop offset="0" stopColor={shade} stopOpacity="0" />
          <Stop offset="1" stopColor={shade} stopOpacity="0.1" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${g}a)`} />
      <Rect width={width} height={height} fill={`url(#${g}b)`} />
    </Svg>
  );
}

/** A single soft orb, used to give flat colour somewhere to fall away to. */
export function Glow({ size, color = '#FFFFFF', opacity = 0.5 }: { size: number; color?: string; opacity?: number }) {
  const g = React.useMemo(nextId, []);
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={g} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${g})`} />
    </Svg>
  );
}

/** Small circular progress used on checklists. */
export function ProgressRing({ progress, size = 28, color = '#17181C', track = '#E4E4E1', stroke = 3 }: { progress: number; size?: number; color?: string; track?: string; stroke?: number }) {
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
