// Voice layer (phase 2, switched off). Speech-to-text and text-to-speech sit behind two small
// interfaces, so the provider can be chosen later and swapped without touching the engine:
//
//   microphone -> SpeechToText -> engine.reply (same text pipeline, same guards) -> TextToSpeech -> speaker
//
// The interviewer model never sees audio. Everything the candidate says goes through the same
// sanitising and injection checks as typed text, and the reply through the same output check.

import type { InterviewEngine, TurnResult } from './engine.ts';
import type { Track } from './types.ts';

export type AudioInput = {
  bytes: Uint8Array;
  /** e.g. "audio/m4a", "audio/webm", "audio/wav". */
  mime: string;
  durationSec?: number;
};

export type Word = { text: string; start: number; end: number };

export type Transcript = {
  text: string;
  /** Word timings when the provider returns them. Needed for pace and pause feedback. */
  words?: Word[];
  durationSec: number;
  /** 0 to 1. Below MIN_CONFIDENCE the app asks the candidate to repeat instead of grading noise. */
  confidence: number;
  language?: string;
};

export interface SpeechToText {
  readonly id: string;
  transcribe(audio: AudioInput, opts: { language: string; hints: string[] }): Promise<Transcript>;
}

export type SpeechAudio = { bytes: Uint8Array; mime: string; durationSec?: number };

export interface TextToSpeech {
  readonly id: string;
  synthesize(text: string, opts: { language: string; voice: Track['voice'] }): Promise<SpeechAudio>;
}

export const VOICE_LIMITS = {
  maxAudioSeconds: 120,
  maxAudioBytes: 4 * 1024 * 1024,
  minConfidence: 0.5,
} as const;

/** Terms speech recognisers get wrong. Passed as hints (keyword boosting) where the provider supports it. */
export const FINANCE_HINTS = [
  'EBITDA', 'EBIT', 'LBO', 'DCF', 'WACC', 'IRR', 'MOIC', 'CAPM', 'PP&E', 'capex', 'accretion', 'dilution', 'enterprise value',
  'equity value', 'net debt', 'covenant', 'unitranche', 'mezzanine', 'PIK', 'carried interest', 'hurdle rate', 'Sharpe ratio',
  'VaR', 'expected shortfall', 'gamma', 'vega', 'theta', 'Black-Scholes', 'Ito', 'heteroskedasticity', 'stationarity', 'Kelly',
  'bid', 'offer', 'basis points',
];

export class VoiceError extends Error {
  constructor(
    public code: 'too_long' | 'too_large' | 'unclear' | 'empty' | 'provider',
    message: string
  ) {
    super(message);
  }
}

const SPOKEN: [RegExp, string][] = [
  [/\$\s?(\d[\d,.]*)\s?(?:million|m)\b/gi, '$1 million dollars'],
  [/\$\s?(\d[\d,.]*)\s?(?:billion|bn)\b/gi, '$1 billion dollars'],
  [/\$\s?(\d[\d,.]*)/g, '$1 dollars'],
  [/(\d+(?:\.\d+)?)x\b/g, '$1 times'],
  [/(\d+(?:\.\d+)?)\s?%/g, '$1 percent'],
  [/\bEV\b/g, 'enterprise value'],
  [/\bP\/E\b/g, 'P E ratio'],
  [/\bD&A\b/g, 'D and A'],
  [/\bM&A\b/g, 'M and A'],
  [/\bbps\b/g, 'basis points'],
  [/\s*\/\s*/g, ' over '],
];

/** Rewrites written shorthand so a synthesiser reads it the way an interviewer would say it. English only for now. */
export function normalizeForSpeech(text: string, language: string): string {
  if (language !== 'English') return text;
  let out = text;
  for (const [re, to] of SPOKEN) out = out.replace(re, to);
  return out.replace(/\s{2,}/g, ' ').trim();
}

const FILLERS = /\b(um+|uh+|erm+|er|like|you know|i mean|sort of|kind of|basically|actually|ähm?|äh|halt|sozusagen|quasi|euh|ben|tipo|este|pues)\b/gi;

export type SpeechMetrics = {
  words: number;
  wordsPerMinute: number;
  fillerWords: number;
  /** Fillers per 100 words. */
  fillerRate: number;
  /** Silences of two seconds or more inside the answer (needs word timings). */
  longPauses: number;
  /** Seconds from the start of the recording to the first word (needs word timings). */
  timeToFirstWordSec: number | null;
};

/** Delivery numbers for the voice feedback (pace, filler words, pauses). */
export function speechMetrics(t: Transcript): SpeechMetrics {
  const words = t.text.trim() ? t.text.trim().split(/\s+/).length : 0;
  const fillerWords = (t.text.match(FILLERS) ?? []).length;
  let longPauses = 0;
  if (t.words) for (let i = 1; i < t.words.length; i++) if (t.words[i].start - t.words[i - 1].end >= 2) longPauses += 1;
  return {
    words,
    wordsPerMinute: t.durationSec > 0 ? Math.round((words / t.durationSec) * 60) : 0,
    fillerWords,
    fillerRate: words ? Math.round((fillerWords / words) * 1000) / 10 : 0,
    longPauses,
    timeToFirstWordSec: t.words?.length ? t.words[0].start : null,
  };
}

export type VoiceTurn = { transcript: Transcript; metrics: SpeechMetrics; result: TurnResult; audio: SpeechAudio | null };

/** One spoken turn: audio in, transcript through the normal engine, audio out. */
export function createVoicePipeline(deps: { stt: SpeechToText; tts: TextToSpeech; engine: InterviewEngine }) {
  return {
    async turn(input: { userId: string; sessionId: string; audio: AudioInput; language: string; voice: Track['voice'] }): Promise<VoiceTurn> {
      const { audio } = input;
      if (audio.bytes.byteLength === 0) throw new VoiceError('empty', 'No audio received.');
      if (audio.bytes.byteLength > VOICE_LIMITS.maxAudioBytes) throw new VoiceError('too_large', 'The recording is too large.');
      if ((audio.durationSec ?? 0) > VOICE_LIMITS.maxAudioSeconds) throw new VoiceError('too_long', 'Keep answers under two minutes.');
      let transcript: Transcript;
      try {
        transcript = await deps.stt.transcribe(audio, { language: input.language, hints: FINANCE_HINTS });
      } catch {
        throw new VoiceError('provider', 'Speech recognition failed.');
      }
      if (transcript.durationSec > VOICE_LIMITS.maxAudioSeconds) throw new VoiceError('too_long', 'Keep answers under two minutes.');
      if (!transcript.text.trim() || transcript.confidence < VOICE_LIMITS.minConfidence) {
        throw new VoiceError('unclear', 'Could not understand the recording. Please repeat your answer.');
      }
      const result = await deps.engine.reply({ userId: input.userId, sessionId: input.sessionId, message: transcript.text });
      let speech: SpeechAudio | null = null;
      if (result.reply) {
        try {
          speech = await deps.tts.synthesize(normalizeForSpeech(result.reply, input.language), { language: input.language, voice: input.voice });
        } catch {
          // The text reply is still valid; the app shows it and can retry the audio.
          speech = null;
        }
      }
      return { transcript, metrics: speechMetrics(transcript), result, audio: speech };
    },
  };
}

/** Providers by id, so the Edge Function can pick one from configuration. */
export class VoiceRegistry {
  private stt = new Map<string, SpeechToText>();
  private tts = new Map<string, TextToSpeech>();
  registerStt(p: SpeechToText) {
    this.stt.set(p.id, p);
    return this;
  }
  registerTts(p: TextToSpeech) {
    this.tts.set(p.id, p);
    return this;
  }
  getStt(id: string | undefined) {
    return id ? (this.stt.get(id) ?? null) : null;
  }
  getTts(id: string | undefined) {
    return id ? (this.tts.get(id) ?? null) : null;
  }
}

/** Test doubles. The "audio" is UTF-8 text, so tests can speak by encoding a string. */
export const mockStt: SpeechToText = {
  id: 'mock',
  async transcribe(audio) {
    const text = new TextDecoder().decode(audio.bytes);
    const tokens = text.trim().split(/\s+/).filter(Boolean);
    const per = 0.4;
    return {
      text,
      words: tokens.map((w, i) => ({ text: w, start: i * per, end: i * per + 0.3 })),
      durationSec: audio.durationSec ?? Math.max(1, tokens.length * per),
      confidence: text.includes('[noise]') ? 0.2 : 0.95,
    };
  },
};

export const mockTts: TextToSpeech = {
  id: 'mock',
  async synthesize(text) {
    return { bytes: new TextEncoder().encode(text), mime: 'text/plain', durationSec: text.split(/\s+/).length / 2.5 };
  },
};
