import { Platform, requireNativeModule } from 'expo-modules-core';

interface TogetherIrNative {
  hasEmitter(): boolean;
  transmit(frequency: number, pattern: number[]): Promise<void>;
}

let native: TogetherIrNative | null = null;
if (Platform.OS === 'android') {
  try {
    native = requireNativeModule<TogetherIrNative>('TogetherIr');
  } catch {
    native = null;
  }
}

export const IrBlaster = {
  /** True on Android phones that ship an infrared emitter. */
  isAvailable(): boolean {
    try {
      return !!native?.hasEmitter();
    } catch {
      return false;
    }
  },
  transmit(frequency: number, pattern: number[]): Promise<void> {
    if (!native) return Promise.reject(new Error('IR not supported'));
    return native.transmit(frequency, pattern);
  },
};
