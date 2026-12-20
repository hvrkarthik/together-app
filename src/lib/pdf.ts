import { File } from 'expo-file-system';
import * as Print from 'expo-print';

/** Turn one or more images into a single PDF (one image per page). */
export async function imagesToPdf(uris: string[]): Promise<string> {
  const pages: string[] = [];
  for (const uri of uris) {
    const b64 = await new File(uri).base64();
    pages.push(`<div style="page-break-after:always;display:flex;align-items:center;justify-content:center;height:100vh"><img style="max-width:100%;max-height:100%" src="data:image/jpeg;base64,${b64}"/></div>`);
  }
  const html = `<html><head><meta name="viewport" content="width=device-width"/><style>@page{margin:0}body{margin:0}</style></head><body>${pages.join('')}</body></html>`;
  const { uri } = await Print.printToFileAsync({ html });
  return uri;
}
