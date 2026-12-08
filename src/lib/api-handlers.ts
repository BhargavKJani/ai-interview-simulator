import { aiEnabled, aiEvaluate, aiNextQuestion, aiPrepPlan, MODEL, type RoundStyle } from "./ai";
import { companyQuestions, getCompany, isLang } from "./companies";
import { demoPrepPlan, readPrepInput, type PrepPlan } from "./prep";
import { billingEnabled } from "./billing/config";
import { isDifficulty, isRoleId, pickQuestions } from "./roles";

function readStyle(b: Record<string, unknown>): RoundStyle {
  return { company: getCompany(b.company)?.id, lang: isLang(b.lang) ? b.lang : "en" };
}
import { evaluateLocally } from "./scoring";
import { analyse, readContext, tailoredQuestions } from "./tailor";
import type { Evaluation, Question } from "./types";

/**
 * Framework-agnostic handlers so they can be unit-tested without Next.js.
 * Every path degrades to the deterministic demo engine when no API key is set,
 * the caller has no paid/free AI session (`opts.ai === false`), or the AI call fails.
 */

/** A short, secret-free reason why Claude wasn't used, returned as `aiError` so setup problems can be diagnosed. */
export function aiErrorCode(err: unknown): string {
  const e = err as { status?: unknown; error?: { error?: { type?: unknown; message?: unknown } } };
  if (typeof e?.status === "number") {
    const inner = e.error?.error;
    const detail = typeof inner?.message === "string" ? `: ${inner.message.replace(/sk-[A-Za-z0-9_-]+/g, "[key]").slice(0, 140)}` : "";
    return `http-${e.status}${detail}`;
  }
  return (err as Error)?.name === "TypeError" ? "network" : "error";
}

export interface AiOptions {
  /** Whether this request may use Claude. Routes decide this from the user's plan; defaults to "a key is set". */
  ai?: boolean;
}

export type HandlerResult<T> = { status: number; body: T | { error: string } };

const MAX_ANSWER = 8000;
const MAX_QUESTIONS = 10;

/** AI is available when a key is set and payments are configured (so only signed-in users with a plan can use it). */
export function statusHandler() {
  const billing = billingEnabled();
  const ai = aiEnabled() && billing;
  return { status: 200, body: { ai, mode: ai ? "ai" : "demo", model: ai ? MODEL : null, billing } };
}

export async function questionHandler(input: unknown, opts: AiOptions = {}): Promise<HandlerResult<{ question: Question; mode: "ai" | "demo" }>> {
  const b = (input ?? {}) as Record<string, unknown>;
  if (!isRoleId(b.role) || !isDifficulty(b.difficulty)) return { status: 400, body: { error: "Invalid role or difficulty" } };
  const index = Number.isInteger(b.index) ? Math.min(Math.max(0, b.index as number), MAX_QUESTIONS - 1) : 0;
  const seed = typeof b.seed === "number" && Number.isFinite(b.seed) ? b.seed : 42;
  const previous = Array.isArray(b.previous)
    ? (b.previous as unknown[])
        .filter((p): p is { question: string; answer: string } => !!p && typeof (p as { question?: unknown }).question === "string" && typeof (p as { answer?: unknown }).answer === "string")
        .slice(0, MAX_QUESTIONS)
    : [];

  const job = readContext(b.context);
  const style = readStyle(b);

  let aiError: string | undefined;
  if (opts.ai ?? aiEnabled()) {
    try {
      const q = await aiNextQuestion(b.role, b.difficulty, previous, index, job, style);
      if (q) return { status: 200, body: { question: q, mode: "ai" } };
      aiError = "empty";
    } catch (err) {
      aiError = aiErrorCode(err);
      console.error(`[ai] question generation failed (${aiError}), using demo bank:`, (err as Error).message);
    }
  }
  // Demo engine: questions about this resume and job first, then the role's question bank.
  const tailored = job ? tailoredQuestions(analyse(job.resume, job.jd), b.difficulty) : [];
  const round = companyQuestions(style.company, b.role, b.difficulty, style.lang ?? "en");
  const list = [...tailored, ...round, ...pickQuestions(b.role, b.difficulty, index + 1, seed)];
  return { status: 200, body: { question: list[Math.min(index, list.length - 1)], mode: "demo", ...(aiError ? { aiError } : {}) } };
}

function isQuestion(q: unknown): q is Question {
  const o = q as Question;
  return !!o && typeof o.text === "string" && o.text.length < 1000 && Array.isArray(o.keywords) && typeof o.hint === "string";
}

export async function evaluateHandler(input: unknown, opts: AiOptions = {}): Promise<HandlerResult<{ evaluation: Evaluation; mode: "ai" | "demo" }>> {
  const b = (input ?? {}) as Record<string, unknown>;
  if (!isRoleId(b.role) || !isDifficulty(b.difficulty)) return { status: 400, body: { error: "Invalid role or difficulty" } };
  if (!isQuestion(b.question)) return { status: 400, body: { error: "Invalid question" } };
  if (typeof b.answer !== "string") return { status: 400, body: { error: "Answer must be a string" } };
  const answer = b.answer.trim().slice(0, MAX_ANSWER);
  const question: Question = {
    id: String(b.question.id ?? "q"),
    text: b.question.text,
    keywords: b.question.keywords.filter((k): k is string => typeof k === "string").slice(0, 10),
    hint: b.question.hint,
  };

  if (!answer) return { status: 200, body: { evaluation: evaluateLocally(question, "", b.difficulty), mode: "demo" } };

  let aiError: string | undefined;
  if (opts.ai ?? aiEnabled()) {
    try {
      return { status: 200, body: { evaluation: await aiEvaluate(b.role, b.difficulty, question, answer, readContext(b.context), readStyle(b)), mode: "ai" } };
    } catch (err) {
      aiError = aiErrorCode(err);
      console.error(`[ai] evaluation failed (${aiError}), using demo scorer:`, (err as Error).message);
    }
  }
  return { status: 200, body: { evaluation: evaluateLocally(question, answer, b.difficulty), mode: "demo", ...(aiError ? { aiError } : {}) } };
}

export async function prepPlanHandler(input: unknown, opts: AiOptions = {}): Promise<HandlerResult<{ plan: PrepPlan; aiError?: string }>> {
  const p = readPrepInput(input, { role: isRoleId, difficulty: isDifficulty, lang: isLang });
  if (!p) return { status: 400, body: { error: "Invalid role or difficulty" } };
  let aiError: string | undefined;
  if (opts.ai ?? aiEnabled()) {
    try {
      const plan = await aiPrepPlan(p);
      if (plan) return { status: 200, body: { plan } };
      aiError = "empty";
    } catch (err) {
      aiError = aiErrorCode(err);
      console.error(`[ai] prep plan failed (${aiError}), using demo plan:`, (err as Error).message);
    }
  }
  return { status: 200, body: { plan: demoPrepPlan(p), ...(aiError ? { aiError } : {}) } };
}
