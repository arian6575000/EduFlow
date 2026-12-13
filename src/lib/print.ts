import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { shareTextFile } from './backup';

/** Make a PDF from HTML and open the share sheet (save / WhatsApp / print). The temp file is removed afterwards. */
export async function sharePdf(html: string, name: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error('shareFailed');
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name });
  } finally { try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* cache file */ } }
}
export async function printDoc(html: string): Promise<void> { await Print.printAsync({ html }); }
export const shareCsv = (name: string, csv: string) => shareTextFile(name, '\ufeff' + csv, 'text/csv');
