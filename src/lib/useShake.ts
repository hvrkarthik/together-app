import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** Calls `onShake` when the device is shaken (acceleration spike). */
export function useShake(onShake: () => void, enabled = true) {
  const cb = useRef(onShake);
  cb.current = onShake;
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let last = 0;
    Accelerometer.setUpdateInterval(120);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const g = Math.sqrt(x * x + y * y + z * z);
      const t = Date.now();
      if (g > 2.5 && t - last > 1200) {
        last = t;
        cb.current();
      }
    });
    return () => sub.remove();
  }, [enabled]);
}
