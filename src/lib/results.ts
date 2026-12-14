import type { Messages } from '../i18n/locales/en';
import { fmt } from '../i18n';
import type { AnswerResult } from './useChallenge';

export function seconds(ms: number): string {
  return (ms / 1000).toFixed(1);
}

export function foundCount(answers: AnswerResult[] = []) {
  return answers.filter((a) => a.completed).length;
}

export function totalMs(answers: AnswerResult[] = []) {
  return answers.reduce((t, a) => t + a.ms, 0);
}

/** One short, encouraging insight about the Cataract View run. Never alarming. */
export function insightFor(answers: AnswerResult[] | undefined, m: Messages): string {
  if (!answers?.length) return '';
  const found = foundCount(answers);
  if (found === answers.length) return m.insight.allFound;
  if (found === 0) return m.insight.noneFound;
  return m.insight.someFound;
}

export function scoreText(answers: AnswerResult[] | undefined, m: Messages) {
  return fmt(m.result.score, { found: foundCount(answers), total: answers?.length ?? 0 });
}
