import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { OfflineBanner } from '@/components/offline-banner';
import { ThemedText } from '@/components/themed-text';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { MaxContentWidth, MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useBookingChat, useSendChat } from '@/features/chat/hooks';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

const TIME = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

/** Chat between a booking's customer and its worker. Phone numbers stay private. */
export default function BookingChatScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const theme = useTheme();
  const chat = useBookingChat(bookingId);
  const send = useSendChat(bookingId);
  const [text, setText] = useState('');
  const scroll = useRef<ScrollView>(null);

  if (chat.isPending) return <LoadingState label="Opening chat…" />;
  if (chat.isError) return <ErrorState error={chat.error} onRetry={() => chat.refetch()} />;

  const { canSend, counterpartName, messages } = chat.data;
  const submit = () => {
    const body = text.trim();
    if (!body || send.isPending) return;
    send.mutate(body, { onSuccess: () => setText('') });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <Stack.Screen options={{ title: counterpartName ?? 'Chat' }} />
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        <OfflineBanner />
        {messages.length === 0 ? (
          <ThemedText themeColor="textSecondary" style={styles.center}>
            {canSend
              ? 'Send a message about the job: directions, timing, what to bring. Your phone number stays private.'
              : 'No messages on this booking.'}
          </ThemedText>
        ) : null}
        <View accessibilityRole="list" style={styles.list}>
          {messages.map((m) => (
            <View key={m.id} style={[styles.wrap, m.mine ? styles.mineWrap : null]}>
              <View
                style={[
                  styles.bubble,
                  m.mine ? styles.mine : styles.theirs,
                  { backgroundColor: m.mine ? theme.primary : theme.backgroundElement },
                ]}
                accessibilityLabel={`${m.mine ? 'You' : (counterpartName ?? 'They')}: ${m.body}`}>
                <ThemedText style={m.mine ? { color: theme.onPrimary } : null}>{m.body}</ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {TIME.format(new Date(m.createdAt))}
              </ThemedText>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <View style={styles.footerInner}>
          {canSend ? (
            <>
              <View style={styles.compose}>
                <Input
                  label="Message"
                  value={text}
                  onChangeText={setText}
                  maxLength={1000}
                  returnKeyType="send"
                  onSubmitEditing={submit}
                  error={send.isError ? toUserMessage(send.error) : undefined}
                  style={styles.flex}
                />
                <Pressable
                  onPress={submit}
                  disabled={!text.trim() || send.isPending}
                  accessibilityRole="button"
                  accessibilityLabel="Send"
                  style={({ pressed }) => [
                    styles.send,
                    { backgroundColor: pressed ? theme.primaryPressed : theme.primary, opacity: !text.trim() ? 0.4 : 1 },
                  ]}>
                  <MaterialCommunityIcons name="send" size={22} color={theme.onPrimary} />
                </Pressable>
              </View>
            </>
          ) : (
            <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
              Chat is open while a worker is assigned and the job isn’t finished.
            </ThemedText>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  content: { padding: Spacing.four, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  list: { gap: Spacing.two },
  wrap: { alignItems: 'flex-start', gap: Spacing.half },
  mineWrap: { alignItems: 'flex-end' },
  bubble: { maxWidth: '85%', paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: Radius.lg },
  mine: { borderBottomRightRadius: Radius.sm },
  theirs: { borderBottomLeftRadius: Radius.sm },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  footerInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  send: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
