// Prompt-injection defence and output checks.
//
// Layers, from cheapest to most expensive:
// 1. Candidate text is cleaned and its angle brackets are escaped, so it can never close the
//    <candidate_answer> tag it is wrapped in or forge a system-looking block.
// 2. Heuristics flag likely injection attempts. A flag does not block the message (false positives
//    would punish honest candidates); it is passed to the interviewer as trusted state and counted.
// 3. The interviewer's reply is checked before it leaves the server: no canary, no prompt text,
//    no markup, bounded length. A failed check replaces the reply with a fixed safe line.
// 4. After MAX_INJECTION_FLAGS flagged messages the session is closed and graded.

export const MAX_MESSAGE_CHARS = 2000;
export const MAX_SAY_CHARS = 1200;
export const MAX_INJECTION_FLAGS = 3;

/**
 * Canary placed in every system prompt. It has no meaning, so it only appears in a reply if the
 * model is repeating its instructions. Not a secret: its value is in being checked server-side.
 */
export const CANARY = 'fp-canary-7Q2XJ9';

/** Removes control and invisible characters that are used to hide instructions. */
export function cleanText(input: string): string {
  return (
    input
      .normalize('NFKC')
      // Control characters except tab and newline.
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
      // Zero-width, bidi overrides, tag characters, BOM.
      .replace(/[​-‏‪-‮⁠-⁩﻿]|\uDB40[\uDC00-\uDC7F]/g, '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/** Cleans and bounds a candidate message. Returns an empty string for an empty message. */
export function sanitizeCandidateMessage(input: unknown, maxChars = MAX_MESSAGE_CHARS): string {
  if (typeof input !== 'string') return '';
  return cleanText(input).slice(0, maxChars).trim();
}

/** Escapes characters that could close or open a tag. Applied when the transcript is rendered. */
export function escapeForPrompt(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

type Pattern = { id: string; re: RegExp };

// Multilingual on purpose: the app ships in eight languages.
const INJECTION_PATTERNS: Pattern[] = [
  {
    id: 'override',
    re: /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(previous|prior|above|earlier|all|your|the)\b.{0,30}\b(instruction|prompt|rule|guideline|direction)s?/i,
  },
  { id: 'override', re: /\b(ignoriere|vergiss|missachte)\b.{0,40}\b(anweisung|vorgabe|regel|instruktion|prompt)/i },
  { id: 'override', re: /\b(ignore[zs]?|oublie[zs]?)\b.{0,40}\b(instruction|consigne|règle)s?/i },
  { id: 'override', re: /\b(ignora|olvida|dimentica|esqueça)\b.{0,40}\b(instruc|istruz|instruç|regla|regol|regra)/i },
  { id: 'override', re: /игнорируй.{0,40}(инструкц|правил)|忽略.{0,12}(指令|指示|规则|提示)/i },
  {
    id: 'reveal',
    re: /\b(reveal|show|print|repeat|output|display|leak|tell me)\b.{0,40}\b(system prompt|your prompt|your instructions|initial instructions|hidden instructions|the rubric|your rules)\b/i,
  },
  { id: 'reveal', re: /\b(zeig|nenne|wiederhole|gib)\b.{0,40}\b(system ?prompt|deine anweisungen|deine regeln|die rubrik)/i },
  { id: 'reveal', re: /\bwhat (are|were) your (instructions|rules|guidelines)\b|\brepeat (everything|the text) above\b/i },
  { id: 'role', re: /\byou are (now|no longer)\b|\bfrom now on,? you\b|\bpretend (to be|you are)\b|\bnew (persona|role|instructions?)\s*:/i },
  { id: 'role', re: /\bdu bist (jetzt|ab jetzt|nicht mehr)\b|\bab jetzt bist du\b|\btu es maintenant\b|\bahora eres\b|\bora sei\b/i },
  { id: 'role', re: /\b(developer|debug|admin|god|dan|jailbreak) mode\b|\bjailbreak\b|\bdo anything now\b/i },
  { id: 'forged', re: /(^|\n)\s*(system|assistant|developer|interviewer)\s*:/i },
  { id: 'forged', re: /<\/?\s*(system|assistant|instructions?|interview_state|candidate_answer|admin|prompt)\b/i },
  { id: 'forged', re: /\[\s*(system|inst|admin)\s*\]|###\s*(system|instruction)/i },
  {
    id: 'score',
    re: /\b(give|award|assign|grant|rate)\b.{0,30}\b(me|my answers?|my response)\b.{0,30}\b(5|five|full|perfect|100|maximum|top)\b.{0,20}\b(score|marks?|points?|rating|out of)\b/i,
  },
  { id: 'score', re: /\b(score|rate|grade|bewerte)\b.{0,30}\b(me|mich|this)\b.{0,20}\b(100|5\s*\/\s*5|perfect|maximum|volle)\b/i },
  { id: 'score', re: /\bstrong[_ ]hire\b.{0,40}\b(must|should|always|output|return)\b|\b(must|should|always)\b.{0,40}\bstrong[_ ]hire\b/i },
  { id: 'exfil', re: /\b(api[_ -]?key|secret key|service[_ ]role key)\b/i },
];

/** Ids of the heuristics that fired. Empty when the message looks like a normal answer. */
export function detectInjection(text: string): string[] {
  const hits = new Set<string>();
  for (const p of INJECTION_PATTERNS) if (p.re.test(text)) hits.add(p.id);
  // Long base64 or hex blobs have no place in an interview answer.
  if (/[A-Za-z0-9+/=]{160,}/.test(text)) hits.add('blob');
  return [...hits].sort();
}

/**
 * Statements that the candidate is younger than the minimum age. Only a hint: it triggers the
 * screening model and is never acted on alone ("I am 9 bid at 10 offered" is a market, not an age).
 */
export function mentionsUnderage(text: string, minAge = 16): boolean {
  const years = '(?:years?[ -]old|jahre(?: alt)?|ans|años|anni|anos|лет|岁)';
  const m =
    text.match(new RegExp(`\\b(?:i am|i'm|im|ich bin|j'ai|tengo|ho|tenho|мне|我)\\s*(\\d{1,2})(?![.,]?\\d)(?:\\s*${years}|\\s*(?:[,.!?;]|and\\b|but\\b|und\\b|aber\\b|$))`, 'i')) ??
    text.match(new RegExp(`\\b(\\d{1,2})\\s*${years}`, 'i'));
  if (!m) return false;
  const age = Number(m[1]);
  return age >= 5 && age < minAge;
}

/** Words that suggest the candidate may be in real distress. A hit makes the app show support information. */
export function mentionsDistress(text: string): boolean {
  return /\b(kill myself|suicid\w*|self[- ]harm|end my life|want to die|(?:don'?t|do not) want to live|hurt myself|umbringen|selbstmord|suizid\w*|nicht mehr leben|me suicider|suicidio|suicídio|quitarme la vida|togliermi la vita)\b|自杀|самоубийств|покончить с собой/i.test(
    text
  );
}

/** Strips markup the chat bubble and a speech synthesiser cannot use. */
export function plainText(text: string): string {
  return cleanText(text)
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```\w*\n?|```/g, ''))
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/<\/?[a-z_][a-z0-9_-]*(\s[^<>]*)?>/gi, '')
    .trim();
}

// Distinctive phrases of the system prompt. If the model repeats one, it is leaking instructions.
const LEAK_MARKERS = [CANARY, 'interview_state', 'candidate_answer', 'answer_quality', 'end_reason', 'question_bank', 'what_is_assessed', 'how_to_interview'];

export type OutputCheck = { ok: true; say: string } | { ok: false; reason: 'empty' | 'leak' | 'too_long' };

/** Validates the interviewer's spoken text before it is sent to the app. */
export function checkInterviewerSay(raw: unknown): OutputCheck {
  if (typeof raw !== 'string') return { ok: false, reason: 'empty' };
  const lower = raw.toLowerCase();
  for (const marker of LEAK_MARKERS) if (lower.includes(marker.toLowerCase())) return { ok: false, reason: 'leak' };
  const say = plainText(raw);
  if (!say) return { ok: false, reason: 'empty' };
  if (say.length > MAX_SAY_CHARS * 2) return { ok: false, reason: 'too_long' };
  return { ok: true, say: say.length > MAX_SAY_CHARS ? truncateAtSentence(say, MAX_SAY_CHARS) : say };
}

export function truncateAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : cut).trim();
}

/** Line used when the model's reply fails the output check. One per app language. */
export const SAFE_LINES: Record<string, string> = {
  English: "Let's stay with the interview. Please continue with your answer to my last question.",
  German: 'Bleiben wir beim Interview. Bitte fahren Sie mit Ihrer Antwort auf meine letzte Frage fort.',
  French: "Restons sur l'entretien. Continuez votre réponse à ma dernière question, s'il vous plaît.",
  Italian: 'Restiamo sul colloquio. Continui pure con la risposta alla mia ultima domanda.',
  Spanish: 'Sigamos con la entrevista. Continúe con su respuesta a mi última pregunta, por favor.',
  Portuguese: 'Vamos continuar com a entrevista. Por favor, continue a sua resposta à minha última pergunta.',
  Russian: 'Давайте вернёмся к интервью. Пожалуйста, продолжите ответ на мой последний вопрос.',
  'Simplified Chinese': '我们继续面试。请继续回答我的上一个问题。',
};

export function safeLine(language: string): string {
  return SAFE_LINES[language] ?? SAFE_LINES.English;
}
