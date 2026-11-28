import { launchCamera, launchImageLibrary, type Asset } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import type { MessageType, RnFileUpload } from '../types/message.types';

/** Format bytes like the web app — Ko/Mo. */
export const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

/** PDF size label: "12.3 Mo → 2.1 Mo" when compression shrank it. */
export const pdfSizeLabel = (size: number, originalSize?: number | null): string => {
  const compressed = formatFileSize(size);
  if (originalSize && originalSize > size) {
    return `${formatFileSize(originalSize)} → ${compressed}`;
  }
  return compressed;
};

export const isPdfMime = (mime?: string | null): boolean => mime === 'application/pdf';

const assetToFile = (asset: Asset): RnFileUpload | null => {
  if (!asset.uri) return null;
  return {
    uri: asset.uri,
    type: asset.type ?? 'image/jpeg',
    name: asset.fileName ?? `image-${Date.now()}.jpg`,
  };
};

/** Gallery pick — resolves null when cancelled. */
export async function pickImageFromLibrary(): Promise<RnFileUpload | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    quality: 0.9,
    selectionLimit: 1,
  });
  if (result.didCancel || !result.assets?.[0]) return null;
  return assetToFile(result.assets[0]);
}

/** Camera capture — resolves null when cancelled. */
export async function captureImageFromCamera(): Promise<RnFileUpload | null> {
  const result = await launchCamera({ mediaType: 'photo', quality: 0.9 });
  if (result.didCancel || !result.assets?.[0]) return null;
  return assetToFile(result.assets[0]);
}

export interface PickedDocument {
  file: RnFileUpload;
  messageType: MessageType;
}

/** Document pick (pdf/doc/xls/txt/video) — images go through the image picker instead. */
export async function pickDocument(): Promise<PickedDocument | null> {
  try {
    const result = await DocumentPicker.pickSingle({
      type: [
        DocumentPicker.types.pdf,
        DocumentPicker.types.doc,
        DocumentPicker.types.docx,
        DocumentPicker.types.xls,
        DocumentPicker.types.xlsx,
        DocumentPicker.types.plainText,
        DocumentPicker.types.video,
      ],
      copyTo: 'cachesDirectory',
    });
    if (!result.uri) return null;
    const mime = result.type ?? 'application/octet-stream';
    return {
      file: {
        uri: result.uri,
        type: mime,
        name: result.name ?? `document-${Date.now()}`,
      },
      messageType: mime.startsWith('image/') ? 'image' : mime.startsWith('audio/') ? 'voice' : 'file',
    };
  } catch (error) {
    if (DocumentPicker.isCancel(error)) return null;
    throw error;
  }
}
