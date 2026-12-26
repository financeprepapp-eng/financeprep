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
import { useLocale, useT } from '@/i18n';
import { confirmAge } from '@/lib/interview';
import { errorKey } from '@/lib/interviewUi';
import { finishInterview, RecruiterError, RUBRIC, sendAnswer, startInterview, type Feedback } from '@/lib/recruiter';
import { RubricBars } from '@/components/RubricBars';
import { colors, pathColors, radius, spacing, themed } from '@/theme';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function InterviewChat() {
  const { path } = useLocalSearchParams<{ path: PathId }>();
  const t = useT();
  const locale = useLocale();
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
    if (!(e instanceof RecruiterError)) return setError({ text: t('common.somethingWrong') });
    // Known codes get the translated text; anything else shows the server's own message.
    const key = errorKey({ code: e.code, text: e.message });
    setError({ text: key ? t(key) : e.message, code: e.code });
  };

  const begin = (confirm: boolean) => {
    setBusy(true);
    setError(null);
    (confirm ? confirmAge() : Promise.resolve())
      .then(() => startInterview(path, locale))
      .then((r) => {
        setSessionId(r.sessionId ?? null);
        if (r.reply) setMessages([{ role: 'assistant', content: r.reply }]);
        setTurnsLeft(r.turnsLeft ?? null);
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    begin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, locale]);

  const send = async () => {
    const text = input.trim();
    if (!text || !sessionId) return;
    setInput('');
    setError(null);
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setBusy(true);
    try {
      const r = await sendAnswer(sessionId, text, locale);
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
      const r = await finishInterview(sessionId, locale);
      if (r.feedback) setFeedback(r.feedback);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  if (feedback) return <FeedbackView feedback={feedback} color={color} />;

  return (
    <Screen area="interview" glow={false}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <View style={styles.headerText}>
          <Text variant="bodyBold">{t('chat.title', { path: getPath(path, locale).title })}</Text>
          {turnsLeft !== null && (
            <Text variant="caption" color={colors.textMuted}>
              {t('chat.answersLeft', { n: turnsLeft })}
            </Text>
          )}
        </View>
        {sessionId && messages.length > 1 && (
          <Button title={t('chat.end')} kind="ghost" color={color} onPress={end} disabled={busy} style={styles.endBtn} />
        )}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <Text variant="caption" color={colors.textMuted} style={styles.aiNotice}>
            {t('chat.aiNotice')}
          </Text>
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
              {error.code === 'limit' && <Button title={t('common.seePremium')} onPress={() => router.push('/paywall')} />}
              {/* Accounts from before the age confirmation was stored: ask once, then start. */}
              {error.code === 'age' && !sessionId && <Button title={t('setup.age')} color={color} onPress={() => begin(true)} disabled={busy} />}
            </Card>
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={t('common.yourAnswer')}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={2000}
            editable={!!sessionId && !busy}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('chat.send')}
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
  const t = useT();
  return (
    <Screen area="interview" glow={false}>
      <ScrollView contentContainerStyle={styles.feedback}>
        <Text variant="title">{t('chat.feedback')}</Text>
        <View style={[styles.score, { borderColor: color }]}>
          <Text variant="title" color={color}>
            {feedback.score}
          </Text>
          <Text variant="caption" color={colors.textMuted}>
            {t('chat.outOf')}
          </Text>
        </View>
        <Text>{feedback.summary}</Text>
        {feedback.rubric && (
          <Card style={styles.section}>
            <Text variant="h3">{t('chat.rubric')}</Text>
            <RubricBars rows={RUBRIC.map((k) => ({ key: k, values: [feedback.rubric![k]] }))} color={color} />
          </Card>
        )}
        <Section title={t('chat.wentWell')} items={feedback.strengths} icon="checkmark-circle" color={colors.success} />
        <Section title={t('chat.improve')} items={feedback.improvements} icon="arrow-up-circle" color={colors.warning} />
        <Section title={t('chat.review')} items={feedback.recommended_topics} icon="book" color={color} />
        <Text variant="caption" color={colors.textMuted} style={styles.aiNotice}>
          {t('chat.aiNotice')}
        </Text>
        <Button title={t('report.open')} kind="secondary" onPress={() => router.replace('/report')} />
        <Button title={t('common.done')} onPress={() => router.back()} />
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

const styles = themed(() => StyleSheet.create({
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
  aiNotice: { textAlign: 'center' },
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
}));
