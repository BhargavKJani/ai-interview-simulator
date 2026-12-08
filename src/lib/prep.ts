import { getCompany, type CompanyId, type InterviewLang } from "./companies";
import { getRole } from "./roles";
import type { Difficulty, RoleId, Scores } from "./types";

/** A 7-day practice plan built from one interview's weak spots (and the job's missing skills). */
export interface PrepDay {
  day: number;
  focus: string;
  tasks: string[];
}

export interface PrepPlan {
  summary: string;
  days: PrepDay[];
  mode: "ai" | "demo";
}

export interface PrepInput {
  role: RoleId;
  difficulty: Difficulty;
  company?: CompanyId;
  lang: InterviewLang;
  overall: number;
  averages: Scores;
  focusAreas: string[];
  weakQuestions: string[];
  missingSkills: string[];
  targetTitle?: string;
}

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const strs = (v: unknown, max: number, n: number) => (Array.isArray(v) ? v.map((x) => str(x, n)).filter(Boolean).slice(0, max) : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 0);

/** Validates what the browser sends (all fields are optional except role/difficulty). */
export function readPrepInput(raw: unknown, valid: { role: (v: unknown) => v is RoleId; difficulty: (v: unknown) => v is Difficulty; lang: (v: unknown) => v is InterviewLang }): PrepInput | null {
  const b = (raw ?? {}) as Record<string, unknown>;
  if (!valid.role(b.role) || !valid.difficulty(b.difficulty)) return null;
  const a = (b.averages ?? {}) as Record<string, unknown>;
  return {
    role: b.role,
    difficulty: b.difficulty,
    company: getCompany(b.company)?.id,
    lang: valid.lang(b.lang) ? b.lang : "en",
    overall: Math.min(100, Math.max(0, Math.round(Number(b.overall) || 0))),
    averages: { clarity: num(a.clarity), depth: num(a.depth), relevance: num(a.relevance) },
    focusAreas: strs(b.focusAreas, 5, 200),
    weakQuestions: strs(b.weakQuestions, 3, 300),
    missingSkills: strs(b.missingSkills, 6, 40),
    targetTitle: str(b.targetTitle, 80) || undefined,
  };
}

const TOPICS: Record<RoleId, string[]> = {
  frontend: ["JavaScript closures, scope and the event loop", "React rendering, hooks and state", "CSS layout, Flexbox and Grid", "Web performance and Core Web Vitals", "Accessibility basics"],
  android: ["Activity and Fragment lifecycle", "Kotlin coroutines and Flow", "Jetpack Compose state", "Room, Retrofit and offline caching", "App architecture (MVVM)"],
  backend: ["REST API design and status codes", "SQL joins, indexes and transactions", "Caching with Redis", "Queues and async processing", "Scaling and system design basics"],
  "data-analyst": ["SQL joins, GROUP BY and window functions", "Statistics: mean, median, hypothesis tests", "Excel / Power BI dashboards", "A/B test analysis", "Telling a story with data"],
  "product-manager": ["Prioritisation (RICE, MoSCoW)", "Product metrics and North Star", "User research and discovery", "Writing a one-page PRD", "Estimation and guesstimates"],
  hr: ["Tell me about yourself (2-minute pitch)", "STAR stories for teamwork and conflict", "Strengths and weaknesses", "Why this company / career goals", "Salary and relocation questions"],
};

const DIM_TIP: Record<keyof Scores, string> = {
  clarity: "Answer in a fixed shape: one-line answer, two or three points, one example",
  depth: "Add a real example with a number and one trade-off to every answer",
  relevance: "Answer the exact question in your first sentence before adding context",
};

/** Rule-based plan when Claude isn't available: weakest dimension first, then gaps, topics and a mock. */
export function demoPrepPlan(p: PrepInput): PrepPlan {
  const role = getRole(p.role)?.title ?? p.role;
  const company = getCompany(p.company);
  const dims = (Object.keys(p.averages) as (keyof Scores)[]).sort((a, b) => p.averages[a] - p.averages[b]);
  const weakest = dims[0];
  const topics = TOPICS[p.role];
  const gaps = p.missingSkills.slice(0, 2);
  const days: PrepDay[] = [
    {
      day: 1,
      focus: `Fix your weakest area: ${weakest}`,
      tasks: [DIM_TIP[weakest], ...(p.focusAreas[0] ? [`Work on: ${p.focusAreas[0]}`] : []), "Re-answer your weakest question out loud and record yourself (3 minutes)."],
    },
    { day: 2, focus: topics[0], tasks: [`Revise ${topics[0]} from notes or docs (45 minutes).`, "Explain it aloud to a friend or your phone in under 2 minutes.", "Write 3 interview questions on it and answer them."] },
    gaps[0]
      ? { day: 3, focus: `Close a gap: ${gaps[0]}`, tasks: [`Do a beginner tutorial on ${gaps[0]} and build one tiny example.`, `Prepare one honest sentence: how you'd get productive with ${gaps[0]} in week one.`, "Add it to your resume only once you've actually used it."] }
      : { day: 3, focus: topics[1], tasks: [`Revise ${topics[1]} (45 minutes).`, "Solve two practice questions on it.", "Note one mistake you made and why."] },
    { day: 4, focus: "Your stories (STAR)", tasks: ["Write 4 STAR stories: a project, a challenge, a conflict, a failure.", "Put a number in every result (time saved, users, %).", "Practise each one aloud in 90 seconds."] },
    { day: 5, focus: gaps[1] ? `Close a gap: ${gaps[1]}` : topics[2], tasks: gaps[1] ? [`Learn the basics of ${gaps[1]} (45 minutes).`, "Connect it to something you already know.", "Answer: 'How would you use it in this job?'"] : [`Revise ${topics[2]} (45 minutes).`, "Do one hands-on exercise.", "Teach it back in two minutes."] },
    {
      day: 6,
      focus: company ? `${company.short}-style round` : "Full mock interview",
      tasks: [company ? `Take a 5-question ${company.name} mock on InterviewAI.` : `Take a 5-question ${role} mock on InterviewAI at ${p.difficulty} level.`, "Use voice mode and keep fillers under 2 per answer.", "Read every model answer and note one phrase to reuse."],
    },
    { day: 7, focus: "Final review", tasks: ["Re-take the interview you scored lowest on and beat your score.", "Prepare 2 questions to ask the interviewer.", "Sleep well: no new topics the night before."] },
  ];
  const target = p.targetTitle ? ` for ${p.targetTitle}` : "";
  return {
    summary: `You scored ${p.overall}/100. This week fixes ${weakest} first${gaps.length ? `, closes ${gaps.join(" and ")}` : ""} and ends with a full mock${target}.`,
    days,
    mode: "demo",
  };
}

/** Trust nothing from the model: exactly 7 days, short strings. */
export function sanitizePlan(raw: unknown): Omit<PrepPlan, "mode"> | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const days = (Array.isArray(r.days) ? r.days : [])
    .slice(0, 7)
    .map((d, i) => {
      const o = (d ?? {}) as Record<string, unknown>;
      return { day: i + 1, focus: str(o.focus, 80), tasks: strs(o.tasks, 4, 200) };
    })
    .filter((d) => d.focus && d.tasks.length);
  if (days.length !== 7) return null;
  return { summary: str(r.summary, 300), days };
}
