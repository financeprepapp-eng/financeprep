import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { getPath, type PathId } from '@/content';
import { finishInterview, RecruiterError, sendAnswer, startInterview, type Feedback } from '@/lib/recruiter';
import { colors, pathColors, radius, spacing } from '@/theme';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function InterviewChat() {
  const { path } = useLocalSearchParams<{ path: PathId }>();
  const color = pathColors[path] ?? colors.primary;
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(true);
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null);
  const [error, setError] = useState<{ text: string; code?: string } | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const started = useRef(false);

  const fail = (e: unknown) => {
    setError(e instanceof RecruiterError ? { text: e.message, code: e.code } : { text: 'Something went wrong' });
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startInterview(path)
      .then((r) => {
        setSessionId(r.sessionId ?? null);
        if (r.reply) setMessages([{ role: 'assistant', content: r.reply }]);
        setTurnsLeft(r.turnsLeft ?? null);
      })
      .catch(fail)
      .finally(() => setBusy(false));
  }, [path]);

  const send = async () => {
    const text = input.trim();
    if (!text || !sessionId) return;
    setInput('');
    setError(null);
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setBusy(true);
    try {
      const r = await sendAnswer(sessionId, text);
      if (r.feedback) setFeedback(r.feedback);
      if (r.reply) setMessages((m) => [...m, { role: 'assistant', content: r.reply! }]);
      if (r.turnsLeft !== undefined) setTurnsLeft(r.turnsLeft);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const r = await finishInterview(sessionId);
      if (r.feedback) setFeedback(r.feedback);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  if (feedback) return <FeedbackView feedback={feedback} color={color} />;

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityLabel="Close" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <View style={styles.headerText}>
          <Text variant="bodyBold">{getPath(path).title} interview</Text>
          {turnsLeft !== null && (
            <Text variant="caption" color={colors.textMuted}>
              {turnsLeft} answers left
            </Text>
          )}
        </View>
        {sessionId && messages.length > 1 && (
          <Button title="End" kind="ghost" color={color} onPress={end} disabled={busy} style={styles.endBtn} />
        )}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {messages.map((m, i) => (
            <View
              key={i}
              style={[
                styles.bubble,
                m.role === 'user' ? [styles.mine, { backgroundColor: color }] : styles.theirs,
              ]}>
              <Text color={m.role === 'user' ? colors.white : colors.text}>{m.content}</Text>
            </View>
          ))}
          {busy && (
            <View style={[styles.bubble, styles.theirs]}>
              <ActivityIndicator color={colors.textMuted} />
            </View>
          )}
          {error && (
            <Card style={styles.error}>
              <Text color={colors.danger}>{error.text}</Text>
              {error.code === 'limit' && <Button title="See Premium" onPress={() => router.push('/paywall')} />}
            </Card>
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Your answer"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={2000}
            editable={!!sessionId && !busy}
          />
          <Pressable
            accessibilityLabel="Send"
            onPress={send}
            disabled={!input.trim() || busy || !sessionId}
            style={[styles.send, { backgroundColor: color, opacity: !input.trim() || busy ? 0.4 : 1 }]}>
            <Ionicons name="arrow-up" size={22} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function FeedbackView({ feedback, color }: { feedback: Feedback; color: string }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.feedback}>
        <Text variant="title">Your feedback</Text>
        <View style={[styles.score, { borderColor: color }]}>
          <Text variant="title" color={color}>
            {feedback.score}
          </Text>
          <Text variant="caption" color={colors.textMuted}>
            out of 100
          </Text>
        </View>
        <Text>{feedback.summary}</Text>
        <Section title="What went well" items={feedback.strengths} icon="checkmark-circle" color={colors.success} />
        <Section title="What to improve" items={feedback.improvements} icon="arrow-up-circle" color={colors.warning} />
        <Section title="Lessons to review" items={feedback.recommended_topics} icon="book" color={color} />
        <Button title="Done" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}

function Section({
  title,
  items,
  icon,
  color,
}: {
  title: string;
  items: string[];
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  if (!items.length) return null;
  return (
    <Card style={styles.section}>
      <Text variant="h3">{title}</Text>
      {items.map((t, i) => (
        <View key={i} style={styles.item}>
          <Ionicons name={icon} size={18} color={color} />
          <Text variant="small" style={styles.flex}>
            {t}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: { flex: 1 },
  endBtn: { minHeight: 36, paddingHorizontal: spacing.md },
  chat: { padding: spacing.lg, gap: spacing.md },
  bubble: { maxWidth: '85%', padding: spacing.md, borderRadius: radius.lg },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  error: { gap: spacing.sm, borderColor: colors.dangerSoft, backgroundColor: colors.dangerSoft },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    maxHeight: 140,
    minHeight: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  feedback: { padding: spacing.xl, gap: spacing.lg },
  score: { alignSelf: 'center', alignItems: 'center', padding: spacing.lg, borderWidth: 4, borderRadius: 999, width: 140, height: 140, justifyContent: 'center' },
  section: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
