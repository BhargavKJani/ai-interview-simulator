import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse, findProjects, findSkills, guessRole, jobTitle, readContext, tailoredQuestions } from "@/lib/tailor";

const resume = readFileSync("tests/fixtures/resume.txt", "utf8");
const jd = readFileSync("tests/fixtures/jd.txt", "utf8");

describe("resume ↔ job match", () => {
  it("finds skills without false hits (Java ≠ JavaScript, Go ≠ Google)", () => {
    expect(findSkills("JavaScript and React")).toEqual(expect.arrayContaining(["JavaScript", "React"]));
    expect(findSkills("JavaScript and React")).not.toContain("Java");
    expect(findSkills("I love Google products")).not.toContain("Go");
    expect(findSkills("Spring Boot and Java 17")).toEqual(expect.arrayContaining(["Java", "Spring Boot"]));
  });

  it("scores the match and lists missing skills", () => {
    const p = analyse(resume, jd);
    expect(p.title).toBe("Frontend Engineer (React)");
    expect(p.role).toBe("frontend");
    expect(p.matched).toEqual(expect.arrayContaining(["React", "TypeScript", "Redux", "Testing"]));
    expect(p.missing).toEqual(expect.arrayContaining(["Next.js", "Accessibility", "GraphQL"]));
    expect(p.score).toBeGreaterThan(40);
    expect(p.score).toBeLessThan(90);
  });

  it("picks project lines with numbers first", () => {
    const projects = findProjects(resume);
    expect(projects[0]).toMatch(/\d/);
    expect(projects.some((l) => /checkout page/.test(l))).toBe(true);
  });

  it("guesses roles and titles", () => {
    expect(guessRole("Android Developer – Kotlin, Jetpack Compose")).toBe("android");
    expect(guessRole("Data Analyst: SQL, Power BI, Excel")).toBe("data-analyst");
    expect(guessRole("We need an HR executive for recruitment and payroll")).toBe("hr");
    expect(guessRole("")).toBeNull();
    expect(jobTitle("Senior Product Manager\nAbout us…")).toBe("Senior Product Manager");
  });

  it("builds demo questions about the candidate's projects, strengths and gaps", () => {
    const qs = tailoredQuestions(analyse(resume, jd), "mid");
    const text = qs.map((q) => q.text).join(" ");
    expect(text).toMatch(/On your resume you wrote/);
    expect(text).toMatch(/asks for Next\.js/);
    expect(text).toMatch(/Frontend Engineer \(React\)/);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
  });

  it("validates and trims context from the browser", () => {
    expect(readContext(null)).toBeNull();
    expect(readContext({ resume: 5, jd: "" })).toBeNull();
    const c = readContext({ resume: "x".repeat(50_000), jd: "React dev" })!;
    expect(c.resume.length).toBe(12_000);
    expect(c.jd).toBe("React dev");
  });
});

describe("question handler with a job context (demo engine)", () => {
  it("asks about the resume first, then falls back to the role bank", async () => {
    const { questionHandler } = await import("@/lib/api-handlers");
    const first = await questionHandler({ role: "frontend", difficulty: "mid", index: 0, context: { resume, jd } }, { ai: false });
    expect(first.status).toBe(200);
    expect((first.body as { question: { text: string } }).question.text).toMatch(/On your resume you wrote/);
    const late = await questionHandler({ role: "frontend", difficulty: "mid", index: 9, context: { resume, jd } }, { ai: false });
    expect((late.body as { question: { id: string } }).question.id).toMatch(/^frontend-/);
    const plain = await questionHandler({ role: "frontend", difficulty: "mid", index: 0, context: "junk" }, { ai: false });
    expect((plain.body as { question: { id: string } }).question.id).toMatch(/^frontend-/);
  });
});

describe("resume files", () => {
  it("reads text from a PDF resume", async () => {
    const { readResumeFile } = await import("@/lib/resume-file");
    const bytes = readFileSync("tests/fixtures/resume.pdf");
    const text = await readResumeFile(Object.assign(new Blob([bytes], { type: "application/pdf" }), { name: "resume.pdf" }));
    expect(text).toMatch(/checkout page/);
    expect(analyse(text, jd).matched).toContain("React");
  });

  it("rejects unsupported and empty files", async () => {
    const { readResumeFile } = await import("@/lib/resume-file");
    await expect(readResumeFile(Object.assign(new Blob(["x"], { type: "image/png" }), { name: "a.png" }))).rejects.toThrow(/PDF or a \.txt/);
    await expect(readResumeFile(Object.assign(new Blob(["hi"], { type: "text/plain" }), { name: "a.txt" }))).rejects.toThrow(/Couldn't read/);
  });
});
