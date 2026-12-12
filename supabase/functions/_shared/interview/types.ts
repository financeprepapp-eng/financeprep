// Shared types of the interview engine (AI recruiter v2).
// Everything in _shared/interview is plain TypeScript with no Deno or Node imports,
// so the same code runs in the Edge Function, in the unit tests and in the eval script.

export type PathId = 'ib' | 'pe' | 'quant';

export type TrackId =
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

/** One line of the rubric. Scored 1 to 5 by the grader, weights sum to 1 per track. */
export type Criterion = {
  key: string;
  label: string;
  weight: number;
  description: string;
  /** What a 1, a 3 and a 5 look like. Keeps scores comparable between mocks. */
  anchors: { 1: string; 3: string; 5: string };
};

export type Stage = {
  id: string;
  title: string;
  /** What the interviewer wants to find out in this stage. */
  goal: string;
  /** Rough number of candidate answers to spend here in a full-length mock. */
  turns: number;
};

/** A question with a checked reference answer. Numeric references are recomputed in tests. */
export type BankItem = {
  id: string;
  stage: string;
  question: string;
  /** What a correct, strong answer contains. The interviewer and the grader judge against this. */
  reference: string;
  followUps: string[];
  /** Lesson topic to recommend when the candidate struggles here. */
  topic: string;
};

export type Topic = {
  id: string;
  label: string;
  /** Unit ids in src/content/units the app can link to. */
  unitIds: string[];
};

export type Track = {
  id: TrackId;
  path: PathId;
  title: string;
  /** One line for the track picker. */
  subtitle: string;
  persona: {
    /** Who the interviewer is, e.g. "a vice president at a bulge-bracket investment bank". */
    role: string;
    /** The seat the candidate is interviewing for. */
    candidateRole: string;
    /** Tone and habits. */
    style: string;
  };
  stages: Stage[];
  rubric: Criterion[];
  bank: BankItem[];
  topics: Topic[];
  /** Candidate answers in a full-length mock. A short mock uses SHORT_TURNS. */
  maxTurns: number;
  /** Abstract voice for phase 2. Mapped to a real voice id by the TTS provider adapter. */
  voice: 'measured' | 'brisk' | 'warm';
  /** True until a human expert has reviewed the question bank and rubric. */
  draft: boolean;
};

export type InterviewLength = 'short' | 'full';
export type InterviewMode = 'text' | 'voice';

export const MOVES = ['greeting', 'question', 'follow_up', 'hint', 'correction', 'redirect', 'wrap_up'] as const;
export type Move = (typeof MOVES)[number];

export const ANSWER_QUALITY = ['none', 'weak', 'partial', 'good', 'excellent'] as const;
export type AnswerQuality = (typeof ANSWER_QUALITY)[number];

export const END_REASONS = ['none', 'completed', 'candidate_request', 'underage', 'abuse'] as const;
export type EndReason = (typeof END_REASONS)[number];

/** What the interviewer model returns on every turn (structured output). */
export type InterviewerTurn = {
  /** The words spoken to the candidate. The only field the app ever sees. */
  say: string;
  stage: string;
  move: Move;
  /** Private note on the candidate's last answer, kept for the grader. */
  note: string;
  answer_quality: AnswerQuality;
  end: boolean;
  end_reason: EndReason;
};

export type CriterionScore = {
  key: string;
  label: string;
  score: number;
  /** Verbatim quote from the candidate that supports the score. Empty when none was found. */
  evidence: string;
  comment: string;
};

export type Feedback = {
  /** 0 to 100, computed in code from the weighted rubric, not taken from the model. */
  score: number;
  band: 'strong_hire' | 'likely_pass' | 'borderline' | 'not_ready';
  /** Rubric key to score, same shape the v1 app already charts. */
  rubric: Record<string, number>;
  criteria: CriterionScore[];
  summary: string;
  strengths: string[];
  improvements: string[];
  /** Two or three answers rewritten the way a strong candidate would give them. */
  model_answers: { question: string; better_answer: string }[];
  recommended_topics: { id: string; label: string; unitIds: string[] }[];
  /** Low when the candidate gave too few answers to judge. */
  confidence: 'low' | 'medium' | 'high';
  /** Shown under every feedback card. */
  disclaimer: string;
};

export type ChatRole = 'user' | 'assistant';

export type StoredMessage = {
  role: ChatRole;
  /** Candidate: raw text as typed or transcribed. Interviewer: the raw JSON turn. */
  content: string;
  meta?: MessageMeta | null;
};

export type MessageMeta = {
  /** Candidate turn number, 1-based. */
  turn?: number;
  turnsLeft?: number;
  /** Injection heuristics that fired on this candidate message. */
  flags?: string[];
  /** Interviewer side: parsed fields kept for analytics. */
  stage?: string;
  move?: Move;
  quality?: AnswerQuality;
  /** True when the model's output was replaced by the safe fallback line. */
  replaced?: boolean;
};

export type Session = {
  id: string;
  userId: string;
  track: TrackId;
  path: PathId;
  status: 'active' | 'finished';
  mockNumber: number;
  length: InterviewLength;
  mode: InterviewMode;
  language: string;
  /** Count of candidate messages flagged as injection attempts. */
  injectionFlags: number;
};
