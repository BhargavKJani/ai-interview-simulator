import type { Difficulty, Question, RoleId } from "./types";

/**
 * "Practice for a real job": compare a resume with a job description on the device,
 * then tailor the interview to it. Claude gets the (trimmed) texts when the user has an AI use;
 * the demo engine builds questions from the skills and projects found here.
 */

interface Skill {
  name: string;
  re: RegExp;
  role?: RoleId;
}

const s = (name: string, pattern: string, role?: RoleId): Skill => ({ name, re: new RegExp(`(?:^|[^a-z0-9+#.])(?:${pattern})(?![a-z0-9+#])`, "i"), role });

export const SKILLS: Skill[] = [
  s("JavaScript", "javascript|js|es6", "frontend"),
  s("TypeScript", "typescript|ts", "frontend"),
  s("React", "react(?:\\.js|js)?", "frontend"),
  s("Next.js", "next\\.?js", "frontend"),
  s("Angular", "angular", "frontend"),
  s("Vue", "vue(?:\\.js)?", "frontend"),
  s("HTML", "html5?", "frontend"),
  s("CSS", "css3?|scss|sass", "frontend"),
  s("Tailwind", "tailwind(?:\\s?css)?", "frontend"),
  s("Redux", "redux", "frontend"),
  s("Web performance", "core web vitals|web performance|lighthouse", "frontend"),
  s("Accessibility", "accessibility|a11y|wcag", "frontend"),
  s("Kotlin", "kotlin", "android"),
  s("Android", "android", "android"),
  s("Jetpack Compose", "jetpack compose|compose ui", "android"),
  s("Flutter", "flutter", "android"),
  s("Dart", "dart", "android"),
  s("Swift", "swift(?:ui)?", "android"),
  s("React Native", "react native", "android"),
  s("Firebase", "firebase", "android"),
  s("Node.js", "node(?:\\.js|js)?", "backend"),
  s("Express", "express(?:\\.js)?", "backend"),
  s("Java", "java(?!script)", "backend"),
  s("Spring Boot", "spring(?:\\s?boot)?", "backend"),
  s("Python", "python", "backend"),
  s("Django", "django", "backend"),
  s("FastAPI", "fastapi", "backend"),
  s("Go", "golang|go lang", "backend"),
  s("C++", "c\\+\\+", "backend"),
  s("C#", "c#|\\.net|dotnet", "backend"),
  s("PHP", "php|laravel", "backend"),
  s("REST APIs", "rest(?:ful)?(?:\\s?apis?)?", "backend"),
  s("GraphQL", "graphql", "backend"),
  s("Microservices", "micro-?services?", "backend"),
  s("System design", "system design|distributed systems?|scalab(?:le|ility)", "backend"),
  s("SQL", "sql|mysql|postgres(?:ql)?|oracle db", "data-analyst"),
  s("MongoDB", "mongo(?:db)?|nosql", "backend"),
  s("Redis", "redis", "backend"),
  s("Kafka", "kafka|rabbitmq", "backend"),
  s("Docker", "docker|containers?", "backend"),
  s("Kubernetes", "kubernetes|k8s", "backend"),
  s("AWS", "aws|amazon web services|ec2|s3|lambda", "backend"),
  s("Azure", "azure", "backend"),
  s("GCP", "gcp|google cloud", "backend"),
  s("CI/CD", "ci/?cd|github actions|jenkins|devops", "backend"),
  s("Git", "git(?:hub|lab)?", undefined),
  s("Testing", "unit tests?|testing|jest|junit|pytest|selenium|cypress|playwright", undefined),
  s("Data structures & algorithms", "data structures?|algorithms?|dsa|leetcode", undefined),
  s("Linux", "linux|unix|shell scripting|bash", undefined),
  s("Excel", "excel|spreadsheets?", "data-analyst"),
  s("Power BI", "power ?bi", "data-analyst"),
  s("Tableau", "tableau|looker", "data-analyst"),
  s("Statistics", "statistics|statistical|hypothesis testing|regression", "data-analyst"),
  s("Pandas", "pandas|numpy", "data-analyst"),
  s("Machine learning", "machine learning|ml models?|scikit-?learn|deep learning|tensorflow|pytorch", "data-analyst"),
  s("Generative AI", "llms?|generative ai|gen ?ai|prompt engineering|rag", undefined),
  s("ETL & data pipelines", "etl|data pipelines?|airflow|spark|snowflake|bigquery|databricks", "data-analyst"),
  s("A/B testing", "a/b test(?:ing|s)?|experimentation", "product-manager"),
  s("Product roadmap", "roadmaps?|prioriti[sz]ation|product strategy|backlog", "product-manager"),
  s("User research", "user research|customer interviews|discovery|personas?", "product-manager"),
  s("Product metrics", "kpis?|okrs?|north star|retention|funnels?|product analytics", "product-manager"),
  s("Agile / Scrum", "agile|scrum|sprints?|kanban|jira", undefined),
  s("Figma", "figma|wireframes?|prototyp(?:e|ing)", "product-manager"),
  s("Stakeholder management", "stakeholders?", "product-manager"),
  s("Recruitment", "recruit(?:ment|ing)|talent acquisition|hiring", "hr"),
  s("Employee relations", "employee relations|employee engagement|onboarding|grievance", "hr"),
  s("Payroll & compliance", "payroll|labou?r law|pf|esic|compliance", "hr"),
  s("Communication", "communication skills?|presentation skills?", undefined),
  s("Leadership", "team lead|led a team|mentor(?:ing|ed)?|leadership", undefined),
];

export interface Profile {
  title: string;
  role: RoleId | null;
  jdSkills: string[];
  resumeSkills: string[];
  matched: string[];
  missing: string[];
  /** 0-100: share of the job's skills found on the resume (null without both texts). */
  score: number | null;
  projects: string[];
}

export const MAX_RESUME = 12_000;
export const MAX_JD = 8_000;

export function cleanText(t: string, max: number): string {
  return t
    .replace(/\r/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

export function findSkills(text: string): string[] {
  if (!text) return [];
  const padded = ` ${text} `;
  return SKILLS.filter((k) => k.re.test(padded)).map((k) => k.name);
}

const ACTION = /\b(built|developed|designed|led|created|implemented|launched|shipped|migrated|optimi[sz]ed|reduced|improved|automated|architected|managed|owned|scaled|delivered)\b/i;

/** Achievement / project lines from a resume, best first (ones with numbers rank higher). */
export function findProjects(resume: string, max = 4): string[] {
  const lines = resume
    .split(/\n|•|●|▪|◦|‣/)
    .map((l) => l.replace(/^[\s\-*–—·o]+/, "").trim())
    .filter((l) => l.length >= 30 && l.length <= 220 && ACTION.test(l));
  const seen = new Set<string>();
  return lines
    .filter((l) => !seen.has(l.toLowerCase()) && seen.add(l.toLowerCase()))
    .sort((a, b) => Number(/\d/.test(b)) - Number(/\d/.test(a)))
    .slice(0, max);
}

/** The role in ROLES that best fits a job description, from its skills and wording. */
export function guessRole(jd: string): RoleId | null {
  if (!jd.trim()) return null;
  const t = jd.toLowerCase();
  const score: Record<RoleId, number> = { frontend: 0, android: 0, backend: 0, "data-analyst": 0, "product-manager": 0, hr: 0 };
  for (const k of SKILLS) if (k.role && k.re.test(` ${jd} `)) score[k.role] += 1;
  if (/front[- ]?end|ui (?:developer|engineer)|web developer/.test(t)) score.frontend += 4;
  if (/android|mobile (?:developer|engineer)|app developer/.test(t)) score.android += 4;
  if (/back[- ]?end|server[- ]side|api developer|full[- ]?stack|software engineer|sde/.test(t)) score.backend += 3;
  if (/data analyst|business analyst|analytics|bi developer|data scientist/.test(t)) score["data-analyst"] += 4;
  if (/product manager|product owner|\bapm\b|\bpm\b/.test(t)) score["product-manager"] += 4;
  if (/\bhr\b|human resources|recruiter|talent acquisition|people partner/.test(t)) score.hr += 4;
  const best = (Object.entries(score) as [RoleId, number][]).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : null;
}

/** A short job title from the JD: an explicit "Role:/Position:" line, else a short first line. */
export function jobTitle(jd: string): string {
  const m = jd.match(/(?:job title|role|position|designation)\s*[:\-–]\s*([^\n]{3,80})/i);
  if (m) return m[1].trim().replace(/[.,;]$/, "");
  const first = jd.split("\n").map((l) => l.trim()).find((l) => l.length >= 3);
  return first && first.length <= 70 && !/[.!?]$/.test(first) ? first : "";
}

export function analyse(resume: string, jd: string): Profile {
  const jdSkills = findSkills(jd);
  const resumeSkills = findSkills(resume);
  const have = new Set(resumeSkills);
  const matched = jdSkills.filter((k) => have.has(k));
  const missing = jdSkills.filter((k) => !have.has(k));
  return {
    title: jobTitle(jd),
    role: guessRole(jd) ?? guessRole(resume),
    jdSkills,
    resumeSkills,
    matched,
    missing,
    score: resume.trim() && jdSkills.length ? Math.round((matched.length / jdSkills.length) * 100) : null,
    projects: findProjects(resume),
  };
}

const short = (t: string, n = 110) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

/** Demo-engine questions about this candidate and this job (Claude writes its own when available). */
export function tailoredQuestions(p: Profile, difficulty: Difficulty): Question[] {
  const out: Question[] = [];
  const at = p.title ? ` for the ${p.title} role` : "";
  const project = p.projects[0];
  if (project) {
    out.push({
      id: "tailor-project-0",
      text: `On your resume you wrote: "${short(project)}". Walk me through it: what was your part, what was hard, and what was the result?`,
      keywords: ["problem", "my role", "decision", "challenge", "result", "metric"],
      hint: "Use STAR: situation, your task, the actions you took, and a measurable result.",
    });
  }
  const strong = p.matched[0] ?? p.resumeSkills[0];
  if (strong) {
    out.push({
      id: `tailor-skill-${strong}`,
      text:
        difficulty === "junior"
          ? `You list ${strong}. Explain a core concept of ${strong} and show where you used it in a project.`
          : `This job needs strong ${strong}. Tell me about the hardest ${strong} problem you've solved and the trade-offs you made.`,
      keywords: [strong.toLowerCase(), "example", "trade-off", "why", "result"],
      hint: `Pair one solid ${strong} concept with a real example from your work.`,
    });
  }
  const gap = p.missing[0];
  if (gap) {
    out.push({
      id: `tailor-gap-${gap}`,
      text: `The job description asks for ${gap}, which I don't see on your resume. How would you get productive with ${gap} in your first month${at}?`,
      keywords: ["learn", "plan", "related experience", "practice", "week", "mentor"],
      hint: "Be honest, link it to a skill you already have, and give a concrete learning plan.",
    });
  }
  const second = p.projects[1];
  if (second) {
    out.push({
      id: "tailor-project-1",
      text: `Another point on your resume: "${short(second)}". If you did it again today, what would you change and why?`,
      keywords: ["improve", "learned", "trade-off", "scale", "quality", "measure"],
      hint: "Show self-awareness: what worked, what you'd change, and how you'd measure it.",
    });
  }
  out.push({
    id: "tailor-why",
    text: `Why do you want this job${at}, and why are you a good fit for it?`,
    keywords: ["company", "skills", "experience", "impact", "motivation", "growth"],
    hint: "Connect two or three of your strengths to what the job description asks for.",
  });
  return out;
}

export interface JobContext {
  resume: string;
  jd: string;
}

/** Server-side guard for a tailoring context sent by the browser. */
export function readContext(raw: unknown): JobContext | null {
  const c = raw as Partial<JobContext> | null;
  if (!c || typeof c !== "object") return null;
  const resume = typeof c.resume === "string" ? cleanText(c.resume, MAX_RESUME) : "";
  const jd = typeof c.jd === "string" ? cleanText(c.jd, MAX_JD) : "";
  return resume || jd ? { resume, jd } : null;
}
