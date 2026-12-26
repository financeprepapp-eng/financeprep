// Pre-rendered character animations (Blender, animated WebP, 25 frames per second).
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';

import { useReducedMotion } from '@/lib/motion';

const CLIPS = {
  'flame-start': require('../../assets/streak/flame-start.webp'),
  'flame-idle': require('../../assets/streak/flame-idle.webp'),
  'flame-risk': require('../../assets/streak/flame-risk.webp'),
  'flame-freeze': require('../../assets/streak/flame-freeze.webp'),
  'flame-frozen': require('../../assets/streak/flame-frozen.webp'),
  'flame-blue': require('../../assets/streak/flame-blue.webp'),
  'flame-violet': require('../../assets/streak/flame-violet.webp'),
  'flame-green': require('../../assets/streak/flame-green.webp'),
  'flame-rose': require('../../assets/streak/flame-rose.webp'),
  'bix-idle': require('../../assets/streak/bix-idle.webp'),
  'bix-cheer': require('../../assets/streak/bix-cheer.webp'),
  'bix-sad': require('../../assets/streak/bix-sad.webp'),
  'ava-idle': require('../../assets/streak/ava-idle.webp'),
  'ava-cheer': require('../../assets/streak/ava-cheer.webp'),
  'theo-idle': require('../../assets/streak/theo-idle.webp'),
  'theo-cheer': require('../../assets/streak/theo-cheer.webp'),
  'kai-idle': require('../../assets/streak/kai-idle.webp'),
  'kai-cheer': require('../../assets/streak/kai-cheer.webp'),
  'rio-idle': require('../../assets/streak/rio-idle.webp'),
  'rio-cheer': require('../../assets/streak/rio-cheer.webp'),
  'nova-idle': require('../../assets/streak/nova-idle.webp'),
  'nova-cheer': require('../../assets/streak/nova-cheer.webp'),
} as const;

export type Clip = keyof typeof CLIPS;
export type CrewId = 'bix' | 'ava' | 'theo' | 'kai' | 'rio' | 'nova';

/** Clips in order. All but the last carry how long they stay on screen, in ms; the last one loops. */
export type Sequence = [...{ clip: Clip; ms: number }[], { clip: Clip }];

/** Width / height of the crew clips. Flame clips are square. */
export const CREW_RATIO = 320 / 347;

/**
 * Plays a sequence once, then keeps looping its last clip. Decorative, so hidden from screen readers.
 * With reduce motion it shows the last clip as a still image. Give it a new `key` to play again.
 * `still` does the same on purpose, for long lists.
 */
export function Sprite({ play, style, still }: { play: Sequence; style?: StyleProp<ImageStyle>; still?: boolean }) {
  const reduced = useReducedMotion() || !!still;
  const [step, setStep] = useState(0);
  const last = play.length - 1;
  const at = reduced ? last : Math.min(step, last);
  const current = play[at];
  const ms = 'ms' in current ? current.ms : null;
  useEffect(() => {
    if (reduced || ms === null) return;
    const id = setTimeout(() => setStep((s) => s + 1), ms);
    return () => clearTimeout(id);
  }, [reduced, ms, step]);
  return (
    <Image
      source={CLIPS[current.clip]}
      style={style}
      contentFit="contain"
      autoplay={!reduced}
      // Apple's codec can blend transparent animated WebP frames wrong and drop frames.
      useAppleWebpCodec={false}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
