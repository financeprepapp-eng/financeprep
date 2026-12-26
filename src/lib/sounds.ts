// Short feedback sounds for moments that matter: answers, lessons, streaks. No sounds on taps.
// - original sounds, synthesized for this app (no samples, no licences),
// - off in silent mode, never interrupt the learner's own music,
// - can be turned off (Profile > Sounds).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const FILES = {
  correct: require('../../assets/sounds/correct.mp3'),
  wrong: require('../../assets/sounds/wrong.mp3'),
  lessonComplete: require('../../assets/sounds/lesson-complete.mp3'),
  /** The last open lesson of a unit was finished. */
  levelUp: require('../../assets/sounds/level-up.mp3'),
  streakPlusOne: require('../../assets/sounds/streak-plus-one.mp3'),
  streakMilestone: require('../../assets/sounds/streak-milestone.mp3'),
  streakFreeze: require('../../assets/sounds/streak-freeze.mp3'),
};
export type SoundName = keyof typeof FILES;

type SoundState = { enabled: boolean; setEnabled: (on: boolean) => void };

export const useSoundStore = create<SoundState>()(
  persist((set) => ({ enabled: true, setEnabled: (enabled) => set({ enabled }) }), {
    name: 'financeprep-sounds',
    storage: createJSONStorage(() => AsyncStorage),
  })
);

const players = new Map<SoundName, AudioPlayer>();
let current: AudioPlayer | null = null;
let mode: Promise<void> | null = null;

const setMode = () =>
  (mode ??= setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {
    mode = null; // try again next time
  }));

function load(name: SoundName): AudioPlayer {
  let p = players.get(name);
  if (!p) {
    p = createAudioPlayer(FILES[name]);
    players.set(name, p);
  }
  return p;
}

/** Loads sounds ahead of time, so the first one plays without a delay. */
export function preloadSounds(...names: SoundName[]) {
  if (!useSoundStore.getState().enabled) return;
  try {
    setMode();
    names.forEach(load);
  } catch {
    // Sound is a bonus: never let it break a lesson.
  }
}

export async function playSound(name: SoundName) {
  if (!useSoundStore.getState().enabled) return;
  try {
    await setMode();
    current?.pause();
    current = load(name);
    current.seekTo(0).catch(() => {});
    current.play();
  } catch {
    // Same here.
  }
}

/** Plays a sound once when a screen opens (`null` plays nothing), in step with its animation. */
export function useSoundOnMount(name: SoundName | null, delay = 0) {
  useEffect(() => {
    if (!name) return;
    preloadSounds(name);
    const id = setTimeout(() => playSound(name), delay);
    return () => clearTimeout(id);
  }, [name, delay]);
}
