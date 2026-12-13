import { Image } from 'expo-image';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AuthImage } from '@/components/auth-image';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type PhotoState =
  | { kind: 'empty' }
  | { kind: 'uploading'; localUri: string }
  | { kind: 'uploaded'; fileId: string; localUri?: string }
  | { kind: 'failed'; localUri: string; message: string };

/** One image upload field: preview, upload progress, retry, and camera/gallery buttons. */
export function PhotoField({
  label,
  hint,
  state,
  onPick,
  onRemove,
  error,
}: {
  label: string;
  hint?: string;
  state: PhotoState;
  onPick: (source: 'camera' | 'library') => void;
  onRemove?: () => void;
  error?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
      {state.kind !== 'empty' ? <Thumb state={state} onRemove={onRemove} large /> : null}
      {state.kind === 'failed' ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {state.message}
        </ThemedText>
      ) : null}
      <View style={styles.buttons}>
        {Platform.OS !== 'web' ? (
          <Button title="Take photo" variant="secondary" onPress={() => onPick('camera')} style={styles.flex} />
        ) : null}
        <Button
          title={state.kind === 'empty' ? 'Choose from gallery' : 'Replace'}
          variant="secondary"
          onPress={() => onPick('library')}
          style={styles.flex}
        />
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Thumb({ state, onRemove, large }: { state: PhotoState; onRemove?: () => void; large?: boolean }) {
  const theme = useTheme();
  const size = large ? styles.large : styles.small;
  return (
    <View style={[size, styles.thumb, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      {state.kind === 'uploaded' && !state.localUri ? (
        <AuthImage fileId={state.fileId} style={StyleSheet.absoluteFill} />
      ) : 'localUri' in state && state.localUri ? (
        <Image source={{ uri: state.localUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : null}
      {state.kind === 'uploading' ? (
        <View style={styles.overlay}>
          <ActivityIndicator color="#fff" />
        </View>
      ) : null}
      {onRemove && state.kind !== 'uploading' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove photo"
          onPress={onRemove}
          hitSlop={8}
          style={[styles.remove, { backgroundColor: theme.background }]}>
          <ThemedText type="smallBold">✕</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  thumb: { borderRadius: Radius.md, borderWidth: 1, overflow: 'hidden' },
  large: { width: '100%', aspectRatio: 16 / 10 },
  small: { width: 96, height: 96 },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  remove: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
