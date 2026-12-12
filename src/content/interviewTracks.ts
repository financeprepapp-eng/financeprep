// Interview tracks of the AI recruiter v2, as the app lists them. The server owns the questions,
// rubrics and prompts (supabase/functions/_shared/interview/tracks.ts); a test keeps the two in sync.

import type { PathId } from './types';

export type InterviewTrackId =
  | 'ib'
  | 'quant-researcher'
  | 'quant-trader'
  | 'quant-developer'
  | 'quant-risk'
  | 'quant-desk'
  | 'pe-fit'
  | 'pe-technicals'
  | 'pe-case'
  | 'pe-paper-lbo';

export type InterviewTrack = { id: InterviewTrackId; path: PathId; title: string; short: string };

export const INTERVIEW_TRACKS: InterviewTrack[] = [
  { id: 'ib', path: 'ib', title: 'Investment Banking', short: 'IB' },
  { id: 'quant-researcher', path: 'quant', title: 'Quant Researcher', short: 'Researcher' },
  { id: 'quant-trader', path: 'quant', title: 'Quant Trader', short: 'Trader' },
  { id: 'quant-developer', path: 'quant', title: 'Quant Developer', short: 'Developer' },
  { id: 'quant-risk', path: 'quant', title: 'Risk Quant', short: 'Risk' },
  { id: 'quant-desk', path: 'quant', title: 'Desk Quant', short: 'Desk' },
  { id: 'pe-fit', path: 'pe', title: 'PE Fit and deal experience', short: 'Fit' },
  { id: 'pe-technicals', path: 'pe', title: 'PE Technicals', short: 'Technicals' },
  { id: 'pe-case', path: 'pe', title: 'PE Case', short: 'Case' },
  { id: 'pe-paper-lbo', path: 'pe', title: 'Paper LBO', short: 'Paper LBO' },
];

export const interviewTracksOf = (path: PathId) => INTERVIEW_TRACKS.filter((t) => t.path === path);
