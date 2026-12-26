// One weekly quiz: rules, questions on the clock, result. The clock on screen is only a display;
// the server measures the time itself.
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ArenaErrorCard, ArenaHeader, QUIZ_ICON, quizColor } from '@/components/arena';
import { Confetti, CountUp } from '@/components/effects';
import { AnimatedTile } from '@/components/exercises/MultipleChoiceView';
import { pressedTile, tileBase, tileState, tileText, type TileState } from '@/components/exercises/tile';
import { Button, Card, FadeIn, IconBadge, ProgressBar, Screen, Text, tap, type IconName } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { useT, type MessageKey } from '@/i18n';
import { ArenaError, getArena, getBoard, nextQuestion, sendChoice, startQuiz, updatePlayer, type ArenaAnswer, type ArenaBoard, type ArenaQuestion, type ArenaState } from '@/lib/arena';
import { beatenPercent, isArenaQuiz, QUESTION_COUNT, QUESTION_MS, type ArenaQuiz } from '@/lib/arenaUi';
import { haptics } from '@/lib/haptics';
import { playSound } from '@/lib/sounds';
import { colors, spacing, themed } from '@/theme';

type Open = Extract<ArenaQuestion, { done: false }>;

export default function QuizScreen() {
  const { quiz } = useLocalSearchParams<{ quiz: string }>();
  if (!FLAGS.arena || !isArenaQuiz(quiz)) return <Redirect href="/(tabs)/learn" />;
  return <Quiz quiz={quiz} />;
}

/** No screenshots while a question is open (Android and iOS). The web has no such protection. */
function useNoScreenshots(on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    ScreenCapture.preventScreenCaptureAsync('arena').catch(() => {});
    return () => {
      ScreenCapture.allowScreenCaptureAsync('arena').catch(() => {});
    };
  }, [on]);
}

function Quiz({ quiz }: { quiz: ArenaQuiz }) {
  const t = useT();
  const [attempt, setAttempt] = useState<string | null>(null);
  const [question, setQuestion] = useState<Open | null>(null);
  const [answer, setAnswer] = useState<ArenaAnswer | null>(null);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ cause: unknown; retry: () => void } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  // The question that was answered last, so the timer, a tap and leaving the app never answer twice.
  const sent = useRef(-1);

  useNoScreenshots(!!question && !answer);

  const next = useCallback(async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const q = await nextQuestion(id);
      setAnswer(null);
      setPicked(null);
      if (q.done) setFinished(true);
      else {
        sent.current = -1;
        setQuestion(q);
      }
    } catch (cause) {
      setError({ cause, retry: () => next(id) });
    } finally {
      setBusy(false);
    }
  }, []);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await startQuiz(quiz);
      setAttempt(r.attemptId);
      if (r.finished) setFinished(true);
      else await next(r.attemptId);
    } catch (cause) {
      setError({ cause, retry: start });
    } finally {
      setBusy(false);
    }
  };

  const send = useCallback(
    async (choice: number | null) => {
      if (!attempt || !question || sent.current === question.idx) return;
      sent.current = question.idx;
      setPicked(choice);
      setError(null);
      const submit = async () => {
        try {
          // One silent second try covers a short gap in the connection. The first answer to arrive counts.
          const r = await sendChoice(attempt, question.idx, choice).catch((e) => {
            if (e instanceof ArenaError && e.code === 'network') return sendChoice(attempt, question.idx, choice);
            throw e;
          });
          setError(null);
          setAnswer(r);
          if (r.points > 0) haptics.success();
          else if (r.points < 0) haptics.error();
          if (r.points) playSound(r.points > 0 ? 'correct' : 'wrong');
        } catch (cause) {
          setError({ cause, retry: submit });
        }
      };
      await submit();
    },
    [attempt, question]
  );

  // Leaving the app gives up the open question. The clock on the server keeps running anyway.
  const live = !!question && !answer;
  useEffect(() => {
    if (!live) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') send(null);
    });
    return () => sub.remove();
  }, [live, send]);

  const leave = () => {
    const go = () => (router.canGoBack() ? router.back() : router.replace('/arena'));
    if (!live) return go();
    const yes = () => {
      send(null);
      go();
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${t('arena.leaveTitle')}\n\n${t('arena.leaveText')}`)) yes();
      return;
    }
    Alert.alert(t('arena.leaveTitle'), t('arena.leaveText'), [
      { text: t('common.cancel'), style: 'cancel', isPreferred: true },
      { text: t('arena.leave'), style: 'destructive', onPress: yes },
    ]);
  };

  // Android's back button asks the same question as the close button.
  const back = useRef(leave);
  back.current = leave;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <Screen area="lesson">
      <ArenaHeader title={t(`arena.quiz.${quiz}`)} icon="close" onBack={leave} />
      {finished ? (
        <Result quiz={quiz} />
      ) : question ? (
        <Question
          key={question.idx}
          q={question}
          color={quizColor(quiz)}
          answer={answer}
          picked={picked}
          busy={busy}
          onPick={send}
          onNext={() => (answer?.done ? setFinished(true) : attempt && next(attempt))}
          error={error && <ArenaErrorCard error={error.cause} onRetry={error.retry} />}
        />
      ) : (
        <Rules quiz={quiz} busy={busy} onStart={start} error={error && <ArenaErrorCard error={error.cause} onRetry={error.retry} />} />
      )}
    </Screen>
  );
}

const RULES: { icon: IconName; key: MessageKey }[] = [
  { icon: 'timer', key: 'arena.rule.time' },
  { icon: 'ticket', key: 'arena.rule.once' },
  { icon: 'flash', key: 'arena.rule.points' },
  { icon: 'phone-portrait', key: 'arena.rule.leave' },
  { icon: 'shield-checkmark', key: 'arena.rule.fair' },
];

function Rules({ quiz, busy, onStart, error }: { quiz: ArenaQuiz; busy: boolean; onStart: () => void; error: React.ReactNode }) {
  const t = useT();
  const color = quizColor(quiz);
  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <IconBadge name={QUIZ_ICON[quiz]} color={color} size={76} />
          <Text variant="title" style={styles.center}>
            {t(`arena.quiz.${quiz}`)}
          </Text>
          <Text color={colors.textMuted} style={styles.center}>
            {t(`arena.quizSub.${quiz}`)}
          </Text>
        </View>
        <Card style={styles.rules}>
          {RULES.map((r) => (
            <View key={r.key} style={styles.rule}>
              <Ionicons name={r.icon} size={22} color={color} />
              <Text style={styles.flex}>{t(r.key, { n: QUESTION_COUNT, s: QUESTION_MS / 1000 })}</Text>
            </View>
          ))}
        </Card>
        {error}
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('arena.start')} color={color} loading={busy} onPress={onStart} />
      </View>
    </>
  );
}

/** Milliseconds left, counted down from the moment the question arrived. */
function useCountdown(ms: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(ms);
  const end = useRef(onEnd);
  end.current = onEnd;
  const [deadline] = useState(() => Date.now() + ms);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const now = Math.max(0, deadline - Date.now());
      setLeft(now);
      if (!now) {
        clearInterval(id);
        end.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [deadline, running]);
  return left;
}

function Question({
  q,
  color,
  answer,
  picked,
  busy,
  onPick,
  onNext,
  error,
}: {
  q: Open;
  color: string;
  answer: ArenaAnswer | null;
  picked: number | null;
  busy: boolean;
  onPick: (choice: number | null) => void;
  onNext: () => void;
  error: React.ReactNode;
}) {
  const t = useT();
  const [locked, setLocked] = useState(false);
  const pick = (choice: number | null) => {
    if (locked) return;
    setLocked(true);
    onPick(choice);
  };
  const left = useCountdown(q.msLeft, !locked && !answer, () => pick(null));
  const seconds = Math.ceil(left / 1000);
  const hurry = seconds <= 5 && !answer;
  const score = answer?.score ?? q.score;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.between}>
          <Text variant="caption" color={colors.textMuted}>
            {t('arena.question', { i: q.idx + 1, n: QUESTION_COUNT })}
          </Text>
          <Text variant="bodyBold">{t('arena.points', { n: score })}</Text>
        </View>
        <View style={styles.timer} accessible accessibilityLabel={t('arena.secondsLeft', { s: seconds })}>
          <View style={styles.flex}>
            <ProgressBar value={left / QUESTION_MS} color={hurry ? colors.danger : color} height={10} />
          </View>
          <Text variant="h3" color={hurry ? colors.danger : colors.text} style={styles.seconds}>
            {seconds}
          </Text>
        </View>

        {/* Selectable text would make copying into a chat easier, so it stays plain. */}
        <Text variant="h2" selectable={false}>
          {q.prompt}
        </Text>

        <View style={styles.options} accessibilityRole="radiogroup">
          {q.options.map((opt, i) => {
            const state: TileState = answer
              ? i === answer.answer
                ? 'right'
                : i === answer.choice
                  ? 'wrong'
                  : 'idle'
              : picked === i
                ? 'selected'
                : 'idle';
            return (
              <AnimatedTile key={i} index={i} state={state}>
                <Pressable
                  disabled={locked || !!answer}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: picked === i }}
                  onPress={() => {
                    tap();
                    pick(i);
                  }}
                  style={({ pressed }) => [tileBase, tileState[state], pressed && pressedTile]}>
                  <Text variant="bodyBold" color={tileText[state]} selectable={false}>
                    {opt}
                  </Text>
                </Pressable>
              </AnimatedTile>
            );
          })}
        </View>
        {error}
      </ScrollView>
      <View style={styles.footer}>
        {answer ? (
          <FadeIn style={styles.feedback}>
            <Text variant="h3" color={answer.points > 0 ? colors.success : answer.points < 0 ? colors.danger : colors.textMuted}>
              {t(answer.points > 0 ? 'arena.right' : answer.points < 0 ? 'arena.wrong' : 'arena.noAnswer')}
              {`  ${answer.points > 0 ? '+' : ''}${answer.points || '±0'}`}
            </Text>
            <Text variant="small">{answer.why}</Text>
            <Button title={t(answer.done ? 'arena.seeResult' : 'arena.next')} color={color} loading={busy} onPress={onNext} />
          </FadeIn>
        ) : (
          <Button title={t('arena.skip')} kind="ghost" disabled={locked} onPress={() => pick(null)} />
        )}
      </View>
    </>
  );
}

function Result({ quiz }: { quiz: ArenaQuiz }) {
  const t = useT();
  const [state, setState] = useState<ArenaState | null>(null);
  const [board, setBoard] = useState<ArenaBoard | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const color = quizColor(quiz);

  const load = useCallback(() => {
    setError(null);
    Promise.all([getArena(), getBoard(quiz, 'week')])
      .then(([s, b]) => {
        setState(s);
        setBoard(b);
        playSound('lessonComplete');
      })
      .catch(setError);
  }, [quiz]);
  useEffect(load, [load]);

  const mine = state?.quizzes.find((q) => q.quiz === quiz);
  const percent = board?.me ? beatenPercent(board.me.place, board.players) : null;

  const show = async () => {
    setBusy(true);
    try {
      setState(await updatePlayer({ visible: true }));
      setBoard(await getBoard(quiz, 'week'));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!!mine && (mine.correct ?? 0) >= 5 && <Confetti />}
      <ScrollView contentContainerStyle={styles.content}>
        {!!error && <ArenaErrorCard error={error} onRetry={load} />}
        {mine && board && (
          <>
            <View style={styles.hero}>
              <CountUp value={mine.score ?? 0} render={(n) => <Text variant="display" color={color}>{t('arena.points', { n })}</Text>} />
              <Text color={colors.textMuted}>{t('arena.correctOf', { n: mine.correct ?? 0, m: QUESTION_COUNT })}</Text>
              {mine.lastScore !== null && <Text color={colors.textMuted}>{t('arena.lastWeek', { n: mine.lastScore })}</Text>}
            </View>
            {board.me && (
              <Card style={styles.place}>
                <Text variant="h2">{t('arena.place', { n: board.me.place, m: board.players })}</Text>
                {percent !== null && <Text color={colors.textMuted}>{t('arena.beaten', { p: percent })}</Text>}
              </Card>
            )}
            {!state?.player?.visible && (
              <Card style={styles.rules}>
                <Text>{t('arena.hidden')}</Text>
                <Button title={t('arena.showMe')} loading={busy} onPress={show} />
                <Text variant="small" color={colors.textMuted}>
                  {t('arena.showMeHint')}
                </Text>
              </Card>
            )}
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('arena.ranking')} color={color} onPress={() => router.replace({ pathname: '/arena/ranking', params: { quiz } })} />
        <Button title={t('common.done')} kind="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/arena'))} />
      </View>
    </>
  );
}

const styles = themed(() => StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, flexGrow: 1 },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  center: { textAlign: 'center' },
  rules: { gap: spacing.md },
  rule: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  flex: { flex: 1 },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, paddingTop: spacing.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  seconds: { width: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },
  options: { gap: spacing.md },
  feedback: { gap: spacing.sm },
  place: { alignItems: 'center', gap: spacing.xs },
}));
