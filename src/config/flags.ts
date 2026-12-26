// Feature flags. A flag that is false ships the code but shows at most "Coming soon".
// Flip one only after the matching server side is deployed (see vault/02-Architecture).

export const FLAGS = {
  /**
   * AI recruiter v2: one interviewer per role (IB, five quant roles, four PE formats), adaptive
   * follow-ups and a rubric per role. Needs the `interview` Edge Function and its migration.
   */
  interviewV2: false,
  /** Spoken interviews. Phase 2: needs a speech provider behind the `interview` function. */
  interviewVoice: false,
  /**
   * Arena: one timed quiz per week and area with rankings and customizations for the winners.
   * Needs the `arena` Edge Function and its migration. While off, the tab is hidden.
   */
  arena: false,
} as const;

export type FlagName = keyof typeof FLAGS;

export const isEnabled = (flag: FlagName): boolean => FLAGS[flag];
