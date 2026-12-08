import { describe, expect, it, vi } from "vitest";
import { companyQuestions, langInstruction, speechLang } from "@/lib/companies";
import { combineStats, paceLabel, speakingTips, speechStats } from "@/lib/speaking";
import { demoPrepPlan, readPrepInput, sanitizePlan } from "@/lib/prep";
import { isDifficulty, isRoleId } from "@/lib/roles";
import { isLang } from "@/lib/companies";
import { evaluateLocally } from "@/lib/scoring";

describe("company rounds and languages", () => {
  it("serves campus fundamentals for TCS-style and LP stories for Amazon-style", () => {
    expect(companyQuestions("tcs", "frontend", "junior", "en").map((q) => q.id)).toContain("camp-oop");
    expect(companyQuestions("amazon", "backend", "mid", "en")[0].text).toMatch(/customer/);
    expect(companyQuestions(undefined, "frontend", "mid", "en")).toEqual([]);
  });

  it("runs the HR round in Hinglish or Hindi", () => {
    expect(companyQuestions(undefined, "hr", "junior", "hinglish")[0].text).toMatch(/Apne baare mein/);
    expect(companyQuestions("infosys", "frontend", "junior", "hi")[0].text).toMatch(/अपने बारे में/);
    expect(speechLang("hi")).toBe("hi-IN");
    expect(speechLang("hinglish")).toBe("en-IN");
    expect(langInstruction("en")).toBe("");
  });

  it("scores a Hindi answer by content, not as empty", () => {
    const q = companyQuestions(undefined, "hr", "junior", "hi")[0];
    const e = evaluateLocally(q, "मैंने कंप्यूटर साइंस की पढ़ाई की है। मेरा सबसे अच्छा प्रोजेक्ट एक expense tracker था। मेरा लक्ष्य frontend developer बनना है क्योंकि मुझे यूज़र के लिए अच्छे अनुभव बनाने में रुचि है।", "junior");
    expect(e.overall).toBeGreaterThan(30);
  });
});

describe("speaking feedback", () => {
  it("counts filler words, pace and restarts", () => {
    const s = speechStats("Um so basically I I built the app, you know, and like it was actually fast. Matlab users liked it.", 12);
    expect(s.words).toBe(20);
    expect(s.wpm).toBe(100);
    const words = s.fillers.map((f) => f.word);
    expect(words).toEqual(expect.arrayContaining(["um / uh", "basically", "you know", "like", "actually", "matlab"]));
    expect(s.restarts).toBe(1);
  });

  it("does not count 'would like' or 'liked' as fillers", () => {
    expect(speechStats("I would like to join because I liked the product", 5).fillers.find((f) => f.word === "like")).toBeUndefined();
  });

  it("labels pace and gives tips; combines answers", () => {
    expect(paceLabel(130).tone).toBe("good");
    expect(paceLabel(200).tone).toBe("warn");
    expect(speakingTips(speechStats("um um um um um so yeah", 10)).join(" ")).toMatch(/filler|short/);
    const all = combineStats([speechStats("one two three four", 2), undefined, speechStats("five six", 2)])!;
    expect(all.words).toBe(6);
    expect(all.wpm).toBe(90);
    expect(combineStats([undefined])).toBeNull();
  });
});

describe("7-day prep plan", () => {
  const valid = { role: isRoleId, difficulty: isDifficulty, lang: isLang };
  const input = readPrepInput(
    { role: "frontend", difficulty: "mid", company: "amazon", overall: 58, averages: { clarity: 7, depth: 4, relevance: 6 }, focusAreas: ["Give numbers"], missingSkills: ["Next.js", "GraphQL"], targetTitle: "Frontend Engineer" },
    valid,
  )!;

  it("validates input", () => {
    expect(readPrepInput({ role: "x", difficulty: "mid" }, valid)).toBeNull();
    expect(input.company).toBe("amazon");
    expect(input.lang).toBe("en");
  });

  it("builds a demo plan: weakest area first, gaps, a company mock", () => {
    const p = demoPrepPlan(input);
    expect(p.days).toHaveLength(7);
    expect(p.days[0].focus).toMatch(/depth/);
    expect(p.days[2].focus).toMatch(/Next\.js/);
    expect(p.days[5].focus).toMatch(/Amazon/);
    expect(p.summary).toMatch(/58\/100/);
  });

  it("rejects model plans that aren't exactly 7 usable days", () => {
    expect(sanitizePlan({ days: [{ focus: "a", tasks: ["b"] }] })).toBeNull();
    const ok = sanitizePlan({ summary: "s", days: Array.from({ length: 9 }, (_, i) => ({ focus: `d${i}`, tasks: ["t", 3] })) })!;
    expect(ok.days).toHaveLength(7);
    expect(ok.days[0].tasks).toEqual(["t"]);
  });

  it("handler falls back to the demo plan without AI", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const { prepPlanHandler } = await import("@/lib/api-handlers");
    const r = await prepPlanHandler({ role: "hr", difficulty: "junior", lang: "hinglish" }, { ai: false });
    expect(r.status).toBe(200);
    expect((r.body as { plan: { mode: string } }).plan.mode).toBe("demo");
    expect((await prepPlanHandler({ role: "nope" }, { ai: false })).status).toBe(400);
    vi.unstubAllEnvs();
  });
});

describe("question handler with a company round", () => {
  it("asks company questions in demo mode", async () => {
    const { questionHandler } = await import("@/lib/api-handlers");
    const r = await questionHandler({ role: "frontend", difficulty: "junior", index: 0, company: "tcs", lang: "en" }, { ai: false });
    expect((r.body as { question: { id: string } }).question.id).toBe("camp-oop");
    const h = await questionHandler({ role: "hr", difficulty: "junior", index: 1, lang: "hinglish" }, { ai: false });
    expect((h.body as { question: { text: string } }).question.text).toMatch(/kyun/);
  });
});
