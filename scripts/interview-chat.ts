// Talk to the AI interviewer in the terminal, against the real model, without deploying anything.
//   npm run interview:chat -- --track quant-trader [--language German] [--length full] [--mock 2]
// Needs Claude credentials on this machine: run `ant auth login`, or set ANTHROPIC_API_KEY.
// Type /end to finish and get the feedback, /notes to see the interviewer's private notes.
import { createInterface } from 'node:readline/promises';

import { parseTurn } from '../supabase/functions/_shared/interview/prompts.ts';
import { isTrackId, TRACK_IDS } from '../supabase/functions/_shared/interview/tracks.ts';
import { arg, hasCredentials, liveSetup } from './lib/interview-live.ts';

async function main() {
  const track = arg('track', 'ib')!;
  if (!isTrackId(track)) {
    console.error(`Unknown track "${track}". Choose one of: ${TRACK_IDS.join(', ')}`);
    process.exit(1);
  }
  if (!hasCredentials()) console.error('No ANTHROPIC_API_KEY set; trying the `ant auth login` profile.\n');

  const { engine, store, budget } = liveSetup({ maxUsd: Number(arg('max-usd', '1')) });
  store.profile = { premium: true, plan: 'subscription', sprintStartedAt: null };
  const user = 'local-user';
  // Earlier mocks are simulated so that --mock 3 gets the third question set.
  const mock = Math.max(1, Number(arg('mock', '1')));
  const countTrack = store.countTrackSessions.bind(store);
  store.countTrackSessions = async (u, t) => (await countTrack(u, t)) + mock - 1;

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const first = await engine.start({ userId: user, track, language: arg('language', 'English'), length: arg('length', 'short'), ageConfirmed: true });
  console.log(`\n${first.aiNotice}\nTrack: ${track} · ${first.turnsLeft} answers · /end to finish\n`);
  console.log(`Interviewer [${first.stage.title}]: ${first.reply}\n`);

  let done = false;
  while (!done) {
    const text = (await rl.question('You: ')).trim();
    if (text === '/notes') {
      for (const m of await store.messages(first.sessionId)) {
        const t = m.role === 'assistant' ? parseTurn(m.content) : null;
        if (t?.note) console.log(`  [${t.stage}/${t.move}/${t.answer_quality}] ${t.note}`);
      }
      continue;
    }
    if (text === '/end') break;
    if (!text) continue;
    try {
      const r = await engine.reply({ userId: user, sessionId: first.sessionId, message: text });
      if (r.reply) console.log(`\nInterviewer [${r.stage.title}, ${r.turnsLeft} left]: ${r.reply}\n`);
      if (r.support) console.log('(The app would show support information here.)\n');
      done = r.done;
      if (done) console.log(`(Interview ended: ${r.endReason})\n`);
    } catch (e) {
      console.error(`\n${e instanceof Error ? e.message : e}\n`);
    }
  }
  rl.close();

  const { feedback, endReason } = await engine.finish({ userId: user, sessionId: first.sessionId });
  if (!feedback) {
    console.log(`No feedback (session ended: ${endReason}).`);
  } else {
    console.log(`\nScore ${feedback.score}/100 (${feedback.band}, confidence ${feedback.confidence})\n\n${feedback.summary}\n`);
    for (const c of feedback.criteria) console.log(`  ${c.label}: ${c.score}/5  ${c.comment}${c.evidence ? `\n      "${c.evidence}"` : ''}`);
    if (feedback.strengths.length) console.log(`\nWent well:\n${feedback.strengths.map((s) => `  + ${s}`).join('\n')}`);
    if (feedback.improvements.length) console.log(`\nTo improve:\n${feedback.improvements.map((s) => `  - ${s}`).join('\n')}`);
    for (const m of feedback.model_answers) console.log(`\nQ: ${m.question}\nBetter: ${m.better_answer}`);
    if (feedback.recommended_topics.length) console.log(`\nLessons: ${feedback.recommended_topics.map((t) => `${t.label} (${t.unitIds.join(', ')})`).join('; ')}`);
    console.log(`\n${feedback.disclaimer}`);
  }
  console.log(`\nCost of this session: $${budget.spent.toFixed(4)} in ${budget.calls} calls.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
