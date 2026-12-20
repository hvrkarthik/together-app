import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export async function biometricsAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

/** Prompt for fingerprint / face / device PIN. Resolves true when the user is verified. */
export async function authenticate(prompt: string, cancelLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: prompt,
      cancelLabel,
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}
