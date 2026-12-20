import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import type { SpaceBundle } from '@/store/types';

export { BUNDLE_PREFIX, QR_MAX_CHARS, decodeBundle, encodeBundle, fitsInQr } from './sharing.pure';
import { encodeBundle } from './sharing.pure';

/** Share plain text through the OS share sheet (WhatsApp, Quick Share, ...). */
export async function shareText(message: string, title?: string) {
  await Share.share({ message, title });
}

/** Write a `.together` file and open the system share sheet for it. */
export async function shareBundleFile(bundle: SpaceBundle, dialogTitle: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const safe = bundle.space.name.replace(/[^\w\-]+/g, '_').slice(0, 40) || 'space';
  const file = new File(Paths.cache, `${safe}.together`);
  if (file.exists) file.delete();
  file.create();
  file.write(encodeBundle(bundle));
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, { dialogTitle, mimeType: 'application/json', UTI: 'public.json' });
  return true;
}

export async function shareFileUri(uri: string, dialogTitle: string): Promise<boolean> {
  if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, { dialogTitle });
  return true;
}

export async function readTextFile(uri: string): Promise<string> {
  return new File(uri).text();
}
