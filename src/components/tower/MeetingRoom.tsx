// The interview room on the top floor: header with the interviewer at the desk, chat panels,
// the answer field and the written evaluation. Shared by both interview screens.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, FadeIn, Text, tap, usePressDown, type IconName } from '@/components/ui';
import { useT } from '@/i18n';
import {
  DESK,
  DISPLAY_BG,
  DISPLAY_INK,
  LAMP,
  LAMP_INK,
  LAMP_ROOM,
  colors,
  minTouch,
  onColor,
  radius,
  scheme,
  shade,
  skin,
  spacing,
  themed,
} from '@/theme';

import { Crew, type CrewPose } from './Crew';
import { Desk, Plate, WindowView } from './parts';

/** Below this height there is only room for the conversation. */
const LOW_SCREEN = 520;
const SMALL_SCREEN = 700;

/** Trying again right away does not help with these codes, so they get no retry button. */
const FINAL_CODES = ['limit', 'age', 'email_unconfirmed', 'coming_soon', 'disabled', 'auth', 'rate_day', 'cost_day', 'ai_budget'];
export const canRetry = (code?: string) => !code || !FINAL_CODES.includes(code);

export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** Steel bar with the way out, the name of the room and one action. */
export function RoomBar({ title, note, onClose, right }: { title: string; note?: string; onClose: () => void; right?: ReactNode }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.xs }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} hitSlop={4} style={styles.close}>
        <Ionicons name="close" size={26} color="#FFFFFF" />
      </Pressable>
      <View style={styles.flex}>
        <Text variant="bodyBold" color="#FFFFFF" numberOfLines={note ? 1 : 2} maxFontSizeMultiplier={1.4} style={styles.barTitle}>
          {title}
        </Text>
        {!!note && (
          <Text variant="caption" color={DISPLAY_INK} numberOfLines={1} maxFontSizeMultiplier={1.4}>
            {note}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** Small steel key in the bar, for "End". */
export function BarKey({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Button title={title} kind="ghost" textColor="#FFFFFF" onPress={onPress} disabled={disabled} style={styles.barKey} />;
}

/** The room itself: wide window, Nova at the desk, the display on the wall. */
export function RoomScene({
  height,
  pose = 'nova-happy',
  display,
  children,
}: {
  height: number;
  pose?: CrewPose;
  /** Short state on the elevator display. */
  display?: string;
  children?: ReactNode;
}) {
  const t = useT();
  const deskH = Math.round(height * 0.26);
  return (
    <View style={[styles.scene, { height }]}>
      <WindowView height={height - deskH + 8} style={styles.sceneWindow}>
        <View style={styles.mullion} />
      </WindowView>
      <Crew pose={pose} height={height * 0.8} style={[styles.sceneCrew, { bottom: deskH * 0.5 }]} />
      <Desk width={196} height={deskH} style={styles.sceneDesk} />
      <Plate maxLines={1} style={[styles.sceneName, { bottom: deskH * 0.5 - 13 }]}>
        {t('interview.title')}
      </Plate>
      <View style={styles.sceneWall}>
        {!!display && (
          <View style={styles.sign}>
            <Text variant="bodyBold" color={DISPLAY_INK} maxFontSizeMultiplier={1.2} style={styles.signText}>
              {display}
            </Text>
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

/** Interview parts as a row of lights: lit up to the current part. */
export function StageLights({ label, index, total }: { label: string; index: number; total: number }) {
  return (
    <View style={styles.stage} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: index }}>
      <Text variant="caption" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.4} style={styles.flex}>
        {label}
      </Text>
      <View style={styles.stageRow}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.stagePane, i < index && styles.paneLit]} />
        ))}
      </View>
    </View>
  );
}

/** Whole chat screen: bar, room, conversation, and whatever is at the bottom. */
export function MeetingRoom({
  title,
  display,
  thinking,
  stage,
  onClose,
  right,
  scrollRef,
  children,
  footer,
}: {
  title: string;
  display?: string;
  thinking?: boolean;
  stage?: ReactNode;
  onClose: () => void;
  right?: ReactNode;
  scrollRef: RefObject<ScrollViewInstance | null>;
  children: ReactNode;
  footer: ReactNode;
}) {
  const keyboard = useKeyboardOpen();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // With the keyboard open only the bar stays, so the conversation keeps the space.
  const slim = keyboard || height < LOW_SCREEN;
  return (
    <View style={styles.screen}>
      <RoomBar title={title} note={slim ? display : undefined} onClose={onClose} right={right} />
      {!slim && <RoomScene height={height < SMALL_SCREEN ? 112 : 156} pose={thinking ? 'nova-think' : 'nova-happy'} display={display} />}
      {stage}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.chat}
          keyboardShouldPersistTaps="handled"
          // The keyboard makes this area smaller: keep the latest question in view.
          onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {children}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: spacing.md + (keyboard ? 0 : insets.bottom) }]}>{footer}</View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** One turn of the conversation. The interviewer speaks on paper, the learner on steel. */
export function Message({ mine, children }: { mine: boolean; children: string }) {
  return (
    <View style={[styles.message, mine ? styles.mine : styles.theirs]}>
      <Text color={mine ? '#FFFFFF' : colors.text}>{children}</Text>
    </View>
  );
}

/** Three dots on the elevator display while the interviewer thinks. */
export function ThinkingDots() {
  return (
    <View accessibilityRole="progressbar" accessible accessibilityState={{ busy: true }} style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} />
      ))}
    </View>
  );
}

function Dot({ index }: { index: number }) {
  const on = useSharedValue(1);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    on.value = withDelay(index * 180, withRepeat(withSequence(withTiming(0.25, { duration: 380 }), withTiming(1, { duration: 380 })), -1));
    return () => cancelAnimation(on);
  }, [index, on, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: on.value }));
  return <Animated.View style={[styles.dot, style]} />;
}

/** Something the learner should read: an error, support or a closed interview. */
export function Notice({
  title,
  text,
  icon,
  danger,
  children,
}: {
  title?: string;
  text: string;
  icon: IconName;
  danger?: boolean;
  children?: ReactNode;
}) {
  const color = danger ? colors.dangerDark : colors.text;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, danger && styles.noticeDanger]}>
      <View style={styles.noticeRow}>
        <Ionicons name={icon} size={22} color={color} style={styles.noticeIcon} />
        <View style={[styles.flex, styles.noticeText]}>
          {!!title && (
            <Text variant="bodyBold" color={color}>
              {title}
            </Text>
          )}
          <Text variant="small" color={color}>
            {text}
          </Text>
        </View>
      </View>
      {children}
    </View>
  );
}

export function AnswerBar({
  value,
  onChange,
  onSend,
  placeholder,
  maxLength,
  editable,
  canSend,
}: {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  placeholder: string;
  maxLength: number;
  editable: boolean;
  canSend: boolean;
}) {
  const t = useT();
  const [focused, setFocused] = useState(false);
  const press = usePressDown();
  return (
    <View style={styles.answer}>
      <TextInput
        style={[styles.input, focused && styles.inputFocused]}
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={maxLength}
        editable={editable}
      />
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={t('chat.send')}
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        onPress={onSend}
        style={[styles.send, !canSend && styles.sendOff, press.style]}>
        <Ionicons name="arrow-up" size={24} color={canSend ? onColor(colors.cta) : colors.textMuted} />
      </AnimatedPressable>
    </View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** The evaluation: the room at the top, written sheets on the desk below. */
export function Evaluation({
  score,
  onClose,
  children,
  footer,
}: {
  score?: number;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const sceneH = height < SMALL_SCREEN ? 158 : 206;
  return (
    <View style={[styles.screen, styles.wood]}>
      <RoomBar title={t('chat.feedback')} onClose={onClose} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <RoomScene height={sceneH} pose={score === undefined ? 'nova-think' : 'nova-happy'}>
          {score !== undefined && (
            <View accessible accessibilityLabel={`${score} ${t('chat.outOf')}`} style={styles.score}>
              <Text variant="display" accessibilityRole="text" color={DISPLAY_INK} maxFontSizeMultiplier={1.2} style={styles.scoreText}>
                {score}
              </Text>
              <Text variant="caption" color={DISPLAY_INK} maxFontSizeMultiplier={1.3}>
                {t('chat.outOf')}
              </Text>
            </View>
          )}
        </RoomScene>
        <View style={styles.sheets}>
          {children}
          <View style={styles.actions}>{footer}</View>
        </View>
      </ScrollView>
    </View>
  );
}

/** A sheet of paper on the desk. */
export function Sheet({ title, children, index = 0 }: { title?: string; children: ReactNode; index?: number }) {
  return (
    <FadeIn delay={index * 70} from={16} style={styles.sheet}>
      {!!title && (
        <View style={styles.sheetHead}>
          <Text variant="h2" color={colors.text}>
            {title}
          </Text>
        </View>
      )}
      {children}
    </FadeIn>
  );
}

/** A criterion scored 1 to 5, as five windows. */
export function RubricRow({ label, score, children }: { label: string; score: number; children?: ReactNode }) {
  return (
    <View style={styles.rubric}>
      <View accessible accessibilityLabel={`${label}: ${score}/5`} style={styles.rubricHead}>
        <Text variant="bodyBold" style={[styles.flex, styles.rubricLabel]}>
          {label}
        </Text>
        <View style={styles.panes}>
          {[1, 2, 3, 4, 5].map((n) => (
            <View key={n} style={[styles.pane, n <= score && styles.paneLit]} />
          ))}
        </View>
        <Text variant="bodyBold" style={styles.rubricValue}>
          {score}/5
        </Text>
      </View>
      {children}
    </View>
  );
}

export function SheetList({ title, items, icon, color, index }: { title: string; items: string[]; icon: IconName; color: string; index?: number }) {
  if (!items.length) return null;
  return (
    <Sheet title={title} index={index}>
      {items.map((text, i) => (
        <SheetItem key={i} icon={icon} color={color} text={text} />
      ))}
    </Sheet>
  );
}

export function SheetItem({ icon, color, text, note }: { icon: IconName; color: string; text: string; note?: string }) {
  return (
    <View style={styles.item}>
      <Ionicons name={icon} size={20} color={color} />
      <View style={styles.flex}>
        <Text variant="small">{text}</Text>
        {!!note && (
          <Text variant="caption" color={colors.textMuted}>
            {note}
          </Text>
        )}
      </View>
    </View>
  );
}

/** One of two or more big elevator keys, for the length of the interview. */
export function ChoiceKey({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const press = usePressDown();
  return (
    <AnimatedPressable
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[styles.choice, selected && styles.choiceOn, press.style]}>
      {selected && <Ionicons name="checkmark" size={20} color={LAMP_INK} />}
      <Text variant="bodyBold" color={selected ? LAMP_INK : colors.text}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = themed(() => {
  // Steel and the dark surface are close to each other at night, so the learner's panel is lighter then.
  const mine = scheme === 'dark' ? skin.steelSoft : skin.steel;
  return StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.bg },
    wood: { backgroundColor: DESK.front },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingLeft: spacing.sm,
      paddingRight: spacing.md,
      paddingBottom: spacing.xs,
      backgroundColor: skin.steel,
    },
    close: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
    barTitle: { lineHeight: 20 },
    barKey: { minHeight: minTouch, paddingHorizontal: spacing.lg, borderRadius: radius.sm, backgroundColor: skin.steelSoft },
    scene: { overflow: 'hidden', backgroundColor: LAMP_ROOM, borderBottomWidth: 6, borderColor: skin.stone },
    sceneWindow: { position: 'absolute', left: spacing.md, right: spacing.md, top: spacing.sm },
    mullion: { position: 'absolute', left: '38%', top: 0, bottom: 0, width: 6, backgroundColor: skin.stone },
    sceneCrew: { position: 'absolute', right: 48 },
    sceneDesk: { position: 'absolute', right: 0, bottom: 0 },
    sceneName: { position: 'absolute', right: 54, borderWidth: 1, borderColor: skin.stone },
    sceneWall: { position: 'absolute', left: 32, top: 28, maxWidth: '46%', gap: spacing.sm, alignItems: 'flex-start' },
    sign: { backgroundColor: DISPLAY_BG, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 6 },
    signText: { fontSize: 15, lineHeight: 19 },
    stage: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: skin.steel },
    stageRow: { flexDirection: 'row', gap: 4 },
    stagePane: { width: 18, height: 12, backgroundColor: skin.steelSoft },
    chat: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
    footer: { paddingTop: spacing.md, paddingHorizontal: spacing.md, backgroundColor: colors.surface, borderTopWidth: 3, borderTopColor: colors.borderStrong },
    message: { maxWidth: '88%', paddingHorizontal: spacing.md + 2, paddingVertical: spacing.md, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 6 },
    mine: { alignSelf: 'flex-end', backgroundColor: mine, borderColor: shade(mine, 0.35) },
    theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderColor: colors.borderStrong },
    dots: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: spacing.lg,
      height: 36,
      alignItems: 'center',
      borderRadius: radius.sm,
      backgroundColor: DISPLAY_BG,
    },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: DISPLAY_INK },
    notice: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.surface },
    noticeDanger: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
    noticeRow: { flexDirection: 'row', gap: spacing.md },
    noticeIcon: { marginTop: 1 },
    noticeText: { gap: 2 },
    answer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
    input: {
      flex: 1,
      maxHeight: 140,
      minHeight: 50,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.borderStrong,
      paddingHorizontal: spacing.md,
      paddingTop: 13,
      paddingBottom: 11,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.bg,
    },
    inputFocused: { borderColor: colors.primary },
    send: {
      width: 50,
      height: 50,
      borderRadius: 25,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.cta,
      borderBottomWidth: 4,
      borderBottomColor: shade(colors.cta, 0.3),
    },
    sendOff: { backgroundColor: colors.surfaceAlt, borderBottomColor: colors.border },
    score: { alignItems: 'center', minWidth: 104, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, borderRadius: radius.sm, backgroundColor: DISPLAY_BG },
    scoreText: { fontSize: 46, lineHeight: 52, fontVariant: ['tabular-nums'] },
    sheets: { padding: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
    sheet: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.sm, backgroundColor: colors.surface, borderBottomWidth: 5, borderBottomColor: colors.borderStrong },
    sheetHead: { paddingBottom: spacing.sm, borderBottomWidth: 2, borderBottomColor: colors.border },
    actions: { gap: spacing.md },
    rubric: { gap: spacing.xs },
    rubricHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    rubricLabel: { fontSize: 15, lineHeight: 19 },
    rubricValue: { fontSize: 15, minWidth: 28, textAlign: 'right', fontVariant: ['tabular-nums'] },
    panes: { flexDirection: 'row', gap: 4, padding: 4, backgroundColor: skin.steel },
    pane: { width: 16, height: 20, backgroundColor: skin.steelSoft },
    paneLit: { backgroundColor: LAMP },
    item: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
    choice: {
      flex: 1,
      minHeight: 58,
      flexDirection: 'row',
      gap: spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      borderWidth: 2,
      borderBottomWidth: 6,
      borderColor: skin.wood,
      backgroundColor: colors.surface,
    },
    choiceOn: { backgroundColor: LAMP },
  });
});
