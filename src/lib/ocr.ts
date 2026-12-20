import { Platform } from 'react-native';

/** On-device text recognition (ML Kit on Android; Apple Vision to be added for iOS). */
export async function recognizeText(uri: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const mod = require('@react-native-ml-kit/text-recognition');
    const TextRecognition = mod.default ?? mod;
    const result = await TextRecognition.recognize(uri);
    return (result?.text as string | undefined)?.trim() ?? '';
  } catch {
    return null;
  }
}
