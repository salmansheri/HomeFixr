import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';
import { API_URL } from '@/lib/api/config';
import type { components } from '@/lib/api/schema';

export type FileKind = components['schemas']['FileResponse']['kind'];

/** Uploads a picked image. The backend checks the real file type, so the mime type here is a hint. */
export async function uploadImage(kind: FileKind, asset: ImagePickerAsset) {
  const form = new FormData();
  if (Platform.OS === 'web' && asset.file) {
    form.append('file', asset.file);
  } else {
    // In this Expo SDK the global fetch is expo/fetch, which can't send React Native's legacy
    // { uri, name, type } parts; it needs a Blob-like file. expo-file-system's File is one.
    form.append('file', new File(asset.uri));
  }
  const { data } = await api.POST('/api/v1/files', {
    params: { query: { kind } },
    body: form as never,
    bodySerializer: (body) => body as unknown as FormData,
  });
  return data!;
}

/** URL for image sources; uploads are private, so send the Authorization header too (see AuthImage). */
export function fileUrl(id: string): string {
  return `${API_URL}/api/v1/files/${id}`;
}
