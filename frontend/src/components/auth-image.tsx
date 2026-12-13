import { Image, type ImageStyle } from 'expo-image';
import { useEffect, useState } from 'react';
import type { StyleProp } from 'react-native';

import { fileUrl } from '@/features/files/upload';
import { getAccessToken } from '@/lib/auth/session-store';

/** Shows an uploaded file; uploads are private, so the request carries the bearer token. */
export function AuthImage({
  fileId,
  style,
  accessibilityLabel,
}: {
  fileId: string;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getAccessToken().then((t) => alive && setToken(t));
    return () => {
      alive = false;
    };
  }, []);
  if (!token) return null;
  return (
    <Image
      source={{ uri: fileUrl(fileId), headers: { Authorization: `Bearer ${token}` } }}
      style={style}
      contentFit="cover"
      accessibilityLabel={accessibilityLabel}
    />
  );
}
