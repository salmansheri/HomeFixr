import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { OfflineBanner } from '@/components/offline-banner';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { MaxContentWidth, MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import {
  useChatFeedback,
  useConversation,
  useSendMessage,
  useTalkToPerson,
  type ChatMessage,
} from '@/features/support/hooks';
import { useTheme } from '@/hooks/use-theme';
import { ApiError, toUserMessage } from '@/lib/api/errors';

export default function ChatScreen() {
  const theme = useTheme();
  const conversation = useConversation();
  const send = useSendMessage();
  const talk = useTalkToPerson();
  const [text, setText] = useState('');
  const scroll = useRef<ScrollView>(null);

  if (conversation.isPending) return <LoadingState label="Opening chat…" />;
  if (conversation.isError) return <ErrorState error={conversation.error} onRetry={() => conversation.refetch()} />;

  const { id, messages, suggestions } = conversation.data;
  const aiDown = send.error instanceof ApiError && send.error.code === 'AI_UNAVAILABLE';
  const ask = (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || send.isPending) return;
    setText('');
    send.mutate({ conversationId: id, message: trimmed });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        <OfflineBanner />
        {messages.length === 0 ? (
          <View style={styles.intro}>
            <ThemedText type="subtitle">Ask HomeFixr</ThemedText>
            <ThemedText themeColor="textSecondary">
              Questions about your bookings, payments, refunds or prices. Type in English or Tamil. For anything the
              assistant can’t sort out, it passes the chat to the HomeFixr team.
            </ThemedText>
          </View>
        ) : null}
        <View accessibilityRole="list" style={styles.list}>
          {messages.map((m) => (
            <Bubble key={m.id} message={m} />
          ))}
          {send.isPending ? (
            <View
              style={[styles.bubble, styles.bot, { backgroundColor: theme.backgroundElement }]}
              accessibilityLiveRegion="polite">
              <ThemedText themeColor="textSecondary">Typing…</ThemedText>
            </View>
          ) : null}
        </View>

        {aiDown ? (
          <View style={[styles.notice, { borderColor: theme.border }]} accessibilityLiveRegion="polite">
            <ThemedText type="smallBold">The assistant isn’t available right now</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Your question is saved. The answers to common questions are on the Help page, or report the problem and the
              HomeFixr team will get back to you.
            </ThemedText>
            <View style={styles.row}>
              <Button title="Common questions" variant="secondary" onPress={() => router.push('/support')} />
              <Button title="Report a problem" variant="ghost" onPress={() => router.push('/support/report')} />
            </View>
          </View>
        ) : send.isError ? (
          <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
            {toUserMessage(send.error)}
          </ThemedText>
        ) : null}
        {talk.isError ? (
          <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
            {toUserMessage(talk.error)}
          </ThemedText>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <View style={styles.footerInner}>
          {suggestions.length > 0 && !send.isPending ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestions}>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => ask(s)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.suggestion,
                    { borderColor: theme.border, backgroundColor: pressed ? theme.backgroundSelected : theme.background },
                  ]}>
                  <ThemedText type="small">{s}</ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <View style={styles.compose}>
            <Input
              label="Your message"
              value={text}
              onChangeText={setText}
              placeholder="E.g. Where is my plumber?"
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={() => ask(text)}
              style={styles.flex}
            />
            <Pressable
              onPress={() => ask(text)}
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
          {id ? (
            <Button
              title="Talk to a person"
              variant="ghost"
              loading={talk.isPending}
              disabled={send.isPending}
              onPress={() => talk.mutate(id)}
            />
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const theme = useTheme();
  const feedback = useChatFeedback();
  const mine = message.role === 'USER';
  return (
    <View style={[styles.bubbleWrap, mine ? styles.mineWrap : null]}>
      <View
        style={[styles.bubble, mine ? styles.mine : styles.bot, { backgroundColor: mine ? theme.primary : theme.backgroundElement }]}
        accessibilityLabel={`${mine ? 'You' : 'HomeFixr assistant'}: ${message.content}`}>
        <ThemedText style={mine ? { color: theme.onPrimary } : null}>{message.content}</ThemedText>
      </View>
      {!mine ? (
        <View style={styles.feedback}>
          {([true, false] as const).map((helpful) => {
            const chosen = message.feedback === (helpful ? 1 : -1);
            return (
              <Pressable
                key={String(helpful)}
                onPress={() => feedback.mutate({ messageId: message.id, helpful })}
                accessibilityRole="button"
                accessibilityLabel={helpful ? 'Helpful' : 'Not helpful'}
                accessibilityState={{ selected: chosen }}
                hitSlop={8}
                style={styles.thumb}>
                <MaterialCommunityIcons
                  name={helpful ? (chosen ? 'thumb-up' : 'thumb-up-outline') : chosen ? 'thumb-down' : 'thumb-down-outline'}
                  size={18}
                  color={chosen ? theme.text : theme.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  intro: { gap: Spacing.two },
  list: { gap: Spacing.two },
  bubbleWrap: { alignItems: 'flex-start', gap: Spacing.one },
  mineWrap: { alignItems: 'flex-end' },
  bubble: { maxWidth: '85%', paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: Radius.lg },
  mine: { borderBottomRightRadius: Radius.sm },
  bot: { borderBottomLeftRadius: Radius.sm, alignSelf: 'flex-start' },
  feedback: { flexDirection: 'row' },
  thumb: { minWidth: MinTouchTarget, minHeight: MinTouchTarget, alignItems: 'center', justifyContent: 'center' },
  notice: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  footerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  suggestions: { gap: Spacing.two },
  suggestion: {
    minHeight: MinTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  send: {
    width: MinTouchTarget,
    height: MinTouchTarget,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
