// Pure helpers of the Arena screens (no React Native imports, so tests can load them).
import type { Clip } from '@/components/Sprite';
import type { MessageKey } from '@/i18n/ui';

export const ARENA_QUIZZES = ['general', 'quant', 'ib', 'pe'] as const;
export type ArenaQuiz = (typeof ARENA_QUIZZES)[number];
export const isArenaQuiz = (x: unknown): x is ArenaQuiz => ARENA_QUIZZES.includes(x as ArenaQuiz);

export const ARENA_PERIODS = ['week', 'last_week', 'month', 'all'] as const;
export type ArenaPeriod = (typeof ARENA_PERIODS)[number];

export const QUESTION_COUNT = 10;
export const QUESTION_MS = 25_000;

export const FRAME_ITEMS = ['gold', 'silver', 'bronze'] as const;
export type FrameItem = (typeof FRAME_ITEMS)[number];
export const FLAME_ITEMS = ['rose', 'violet', 'blue', 'green'] as const;
export type FlameItem = (typeof FLAME_ITEMS)[number];
export type RewardKind = 'banner' | 'frame' | 'flame' | 'title';

/** Every customization besides the monthly banners. Must match arena_award() in the database. */
export const ARENA_ITEMS: { kind: RewardKind; item: string; label: MessageKey; how: MessageKey }[] = [
  { kind: 'frame', item: 'gold', label: 'arena.item.frame.gold', how: 'arena.how.first' },
  { kind: 'frame', item: 'silver', label: 'arena.item.frame.silver', how: 'arena.how.second' },
  { kind: 'frame', item: 'bronze', label: 'arena.item.frame.bronze', how: 'arena.how.third' },
  { kind: 'flame', item: 'rose', label: 'arena.item.flame.rose', how: 'arena.how.win.general' },
  { kind: 'flame', item: 'violet', label: 'arena.item.flame.violet', how: 'arena.how.win.quant' },
  { kind: 'flame', item: 'blue', label: 'arena.item.flame.blue', how: 'arena.how.win.ib' },
  { kind: 'flame', item: 'green', label: 'arena.item.flame.green', how: 'arena.how.win.pe' },
  { kind: 'title', item: 'general', label: 'arena.item.title.general', how: 'arena.how.win.general' },
  { kind: 'title', item: 'quant', label: 'arena.item.title.quant', how: 'arena.how.win.quant' },
  { kind: 'title', item: 'ib', label: 'arena.item.title.ib', how: 'arena.how.win.ib' },
  { kind: 'title', item: 'pe', label: 'arena.item.title.pe', how: 'arena.how.win.pe' },
];

export const RARITIES = ['new', 'rare', 'epic', 'legend'] as const;
export type Rarity = (typeof RARITIES)[number];
/** What the server knows about a banner. `month` is when it came out, as YYYY-MM. */
export type BannerInfo = { month: string; owners: number; rarity: Rarity };

const LOOK_KEYS: Record<string, MessageKey> = { cosmos: 'arena.look.cosmos', metal: 'arena.look.metal', skyline: 'arena.look.skyline' };
/** Splits a banner id such as "cosmos-1" into look and place. */
export function bannerParts(item: string): { look: string; place: number } {
  const [look, place] = item.split('-');
  return { look, place: Number(place) };
}
/** Name of a look. Looks that came out after this app version show their id, such as "Ocean". */
export function lookName(look: string, t: (key: MessageKey) => string): string {
  const key = LOOK_KEYS[look];
  return key ? t(key) : look.charAt(0).toUpperCase() + look.slice(1);
}

export const itemLabel = (kind: string, item: string | null): MessageKey | undefined =>
  ARENA_ITEMS.find((x) => x.kind === kind && x.item === item)?.label;

export const ARENA_FLAMES: Record<FlameItem, Clip> = { rose: 'flame-rose', violet: 'flame-violet', blue: 'flame-blue', green: 'flame-green' };

const ERROR_KEYS: Record<string, MessageKey> = {
  auth: 'arena.signIn',
  email_unconfirmed: 'chat.confirmEmail',
  coming_soon: 'common.comingSoon',
  disabled: 'common.comingSoon',
  rate_minute: 'arena.slowDown',
  busy: 'arena.slowDown',
  network: 'arena.offline',
  age: 'arena.ageText',
  closed: 'arena.weekOver',
};

/** Translated text for a known error code; undefined means: show the general error. */
export const arenaErrorKey = (code: string | undefined): MessageKey | undefined => (code ? ERROR_KEYS[code] : undefined);

/** Days and hours until the week ends, never less than one hour. */
export function timeLeft(endsAt: string, now: number): { days: number; hours: number } {
  const hours = Math.max(1, Math.ceil((Date.parse(endsAt) - now) / 3_600_000));
  return hours >= 24 ? { days: Math.floor(hours / 24), hours: hours % 24 } : { days: 0, hours };
}

/** "You beat x % of the players". Only meaningful with enough players. */
export const MIN_PLAYERS_FOR_PERCENT = 20;
export function beatenPercent(place: number, players: number): number | null {
  if (players < MIN_PLAYERS_FOR_PERCENT) return null;
  return Math.floor(((players - place) / (players - 1)) * 100);
}
