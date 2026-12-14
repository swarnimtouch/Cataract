import { useCallback, useEffect, useRef, useState } from 'react';
import type { SceneConfig } from '../config/types';

export type ChallengePhase = 'idle' | 'countdown' | 'running' | 'feedback' | 'result';

/** Outcome of one question. */
export interface AnswerResult {
  /** Time taken in ms (equals the time limit if it ran out). */
  ms: number;
  completed: boolean;
  /** The player answered, but wrongly (only one try per question). */
  wrong?: boolean;
}

export interface ChallengeState {
  phase: ChallengePhase;
  /** 3, 2, 1 during the countdown, then 0 for "Go!". */
  count: number;
  /** Index of the current question. */
  qIndex: number;
  /** Elapsed ms on the current question. */
  elapsed: number;
  /** Results of the questions answered so far. */
  answers: AnswerResult[];
}

/** How long the "Found it!" / "Time's up" feedback shows between questions. */
const FEEDBACK_MS = 1200;

/**
 * Drives one scene's mini challenge – a series of questions, always played
 * in Cataract View:
 *   idle → [running → feedback] × N → result
 */
export function useChallenge(scene: SceneConfig, onComplete: (answers: AnswerResult[]) => void) {
  const [state, setState] = useState<ChallengeState>({ phase: 'idle', count: 3, qIndex: 0, elapsed: 0, answers: [] });
  const timers = useRef<number[]>([]);
  const startedAt = useRef(0);
  const answering = useRef(false);
  const qIndexRef = useRef(0);
  const answersRef = useRef<AnswerResult[]>([]);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const questions = scene.questions;

  const clearTimers = () => {
    timers.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timers.current = [];
  };

  const limitFor = useCallback((i: number) => (questions[i]?.timeLimit ?? 10) * 1000, [questions]);

  // `finish` and `runQuestion` call each other, so they go through a ref.
  const runQuestionRef = useRef<(i: number) => void>(() => {});

  const finish = useCallback(
    (completed: boolean, wrong = false) => {
      if (!answering.current) return;
      answering.current = false;
      clearTimers();
      const i = qIndexRef.current;
      const limit = limitFor(i);
      const ms = completed || wrong ? Math.min(performance.now() - startedAt.current, limit) : limit;
      answersRef.current = [...answersRef.current, wrong ? { ms, completed, wrong } : { ms, completed }];
      setState((s) => ({ ...s, phase: 'feedback', elapsed: ms, answers: answersRef.current }));
      timers.current.push(
        window.setTimeout(() => {
          if (i + 1 < questions.length) {
            runQuestionRef.current(i + 1);
          } else {
            setState((s) => ({ ...s, phase: 'result' }));
            completeRef.current(answersRef.current);
          }
        }, FEEDBACK_MS),
      );
    },
    [limitFor, questions.length],
  );

  runQuestionRef.current = (i: number) => {
    qIndexRef.current = i;
    answering.current = true;
    startedAt.current = performance.now();
    const limit = limitFor(i);
    setState((s) => ({ ...s, phase: 'running', qIndex: i, elapsed: 0 }));
    timers.current.push(
      window.setInterval(() => {
        const elapsed = performance.now() - startedAt.current;
        if (elapsed >= limit) finish(false);
        else setState((s) => ({ ...s, elapsed }));
      }, 100),
    );
  };

  const start = useCallback(() => {
    clearTimers();
    answering.current = false;
    answersRef.current = [];
    qIndexRef.current = 0;
    setState({ phase: 'running', count: 0, qIndex: 0, elapsed: 0, answers: [] });
    // no countdown: the first question shows straight away
    runQuestionRef.current(0);
  }, []);

  const cancel = useCallback(() => {
    clearTimers();
    answering.current = false;
    setState((s) => ({ ...s, phase: 'idle', count: 3, elapsed: 0 }));
  }, []);

  /** Report a correct tap or answer for the current question. */
  const hit = useCallback(() => finish(true), [finish]);

  /** Report a wrong tap or answer: one try per question, so it ends the question. */
  const miss = useCallback(() => finish(false, true), [finish]);

  // Reset when the scene changes, and clean up on unmount.
  useEffect(() => {
    cancel();
    return clearTimers;
  }, [scene.id, cancel]);

  return { state, start, cancel, hit, miss, limitMs: limitFor(state.qIndex), question: questions[state.qIndex] };
}

/** Is a tap (in % coords) inside a circular target whose radius is in % of width? */
export function isHit(
  pt: { x: number; y: number },
  target: { x: number; y: number; radius: number },
  aspectRatio: number,
) {
  const dx = pt.x - target.x;
  const dy = (pt.y - target.y) / aspectRatio; // convert height-% into width-% units
  return Math.hypot(dx, dy) <= target.radius;
}
