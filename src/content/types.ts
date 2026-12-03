// Lesson content is data, not UI code. Every lesson must be reviewed for accuracy before launch.

export type PathId = 'ib' | 'pe' | 'quant';
export type BranchId = 'quant-trader' | 'quant-researcher';

type Base = {
  id: string;
  prompt: string;
  /** Shown after answering, right or wrong. */
  explanation: string;
};

export type MultipleChoice = Base & {
  type: 'mc';
  options: string[];
  /** Index into options. */
  answer: number;
};

export type NumberInput = Base & {
  type: 'number';
  answer: number;
  /** Allowed absolute difference. Default 0. */
  tolerance?: number;
  /** Shown next to the input, e.g. "%" or "$". */
  unit?: string;
};

export type MatchPairs = Base & {
  type: 'match';
  /** [term, definition] pairs. Shown shuffled. */
  pairs: [string, string][];
};

export type OrderSteps = Base & {
  type: 'order';
  /** Steps in the correct order. Shown shuffled. */
  steps: string[];
};

export type Exercise = MultipleChoice | NumberInput | MatchPairs | OrderSteps;

export type Lesson = {
  id: string;
  title: string;
  exercises: Exercise[];
};

/** Difficulty shown on the unit banner. */
export type Level = 'basic' | 'intermediate' | 'advanced' | 'expert';

export type Unit = {
  id: string;
  title: string;
  description: string;
  level?: Level;
  lessons: Lesson[];
  /** True while the content has not been reviewed by a human expert. */
  draft?: boolean;
};

export type Branch = {
  id: BranchId;
  title: string;
  subtitle: string;
  unitIds: string[];
};

export type Path = {
  id: PathId;
  title: string;
  short: string;
  subtitle: string;
  icon: string;
  /** Units in order, after the shared foundations. */
  unitIds: string[];
  /** Optional role branches that open after unitIds are done. */
  branches?: Branch[];
};
