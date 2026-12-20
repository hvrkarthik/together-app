import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/** Copy a picked/recorded file into permanent app storage so it survives cache clean-ups. */
export function persistFile(uri: string, preferredName: string): string {
  if (Platform.OS === 'web') return uri;
  const safe = `${Date.now()}_${preferredName.replace(/[^\w.\-]+/g, '_')}`;
  const dest = new File(Paths.document, safe);
  new File(uri).copy(dest);
  return dest.uri;
}
