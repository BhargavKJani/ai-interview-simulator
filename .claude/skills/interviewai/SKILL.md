---
name: interviewai
description: Work on InterviewAI (AI mock interview coach): roles and question bank, voice interviews, Claude questions and scoring, resume + job description tailoring, report card, dashboard or its ₹ plans. Use for any feature, bug or copy change in this repo.
---

# InterviewAI — AI mock interviews for Indian job seekers

InterviewAI runs realistic mock interviews: the interviewer asks one question at a time (spoken aloud), the candidate answers by voice or text, and Claude scores every answer and writes a report card.

**Live:** https://ai-interview-simulator-eta-seven.vercel.app · **Status:** LIVE (payments and Claude on; this is the app being sold) · **AI use name:** "AI interview" (Free 3 · ₹9/day: 10 · ₹49/month: 60 · one interview = one use)

## Features → code

| Feature | Code | AI? |
|---|---|---|
| Roles (Frontend, Android, Backend, Data Analyst, PM, HR) × levels, demo question bank | `src/lib/roles.ts` (`QUESTION_BANK`, `pickQuestions`) | demo |
| Adaptive questions from Claude (forced tool `ask_question`) | `src/lib/ai.ts#aiNextQuestion`, `/api/interview/question` | 1 call per question |
| Answer scoring: clarity, depth, relevance, strengths, fixes, model answer | `src/lib/ai.ts#aiEvaluate`, `src/lib/scoring.ts` (demo scorer), `/api/interview/evaluate` | 1 call per answer |
| **Practice for a real job:** resume (PDF/TXT, read on device with `unpdf`) + job description → match %, matched/missing skills, auto role, tailored questions | `src/lib/tailor.ts`, `src/lib/resume-file.ts`, `src/components/JobPanel.tsx` | Claude gets trimmed resume (≤7k chars) + JD (≤5k) as data; demo builds questions from projects/skills/gaps |
| Voice: questions spoken, answers transcribed (`useSpeech(lang)`: en-IN, hi-IN) | `src/lib/useSpeech.ts` (Web Speech API) | no |
| **Company rounds** (TCS, Infosys, Wipro, Accenture, Amazon, startup-style) + **language** (English, Hinglish, Hindi) | `src/lib/companies.ts` (styles for Claude, demo banks incl. Hindi/Hinglish HR), setup "Company round" + "Language" | Claude follows the style; demo uses the banks |
| **Speaking feedback**: words/min, filler words (English + Hinglish), restarts | `src/lib/speaking.ts`, mic-on time tracked in `InterviewApp` (`micMsRef`), per answer + report summary | no, on-device |
| **7-day prep plan** from weak dimensions, focus areas, missing job skills, company | `src/lib/prep.ts` (demo plan, sanitiser), `aiPrepPlan` in `ai.ts`, `/api/interview/plan` | uses a spare call of the interview's AI session (22 per use) |
| **Shareable score card** (1080×1350 PNG, Web Share / download, WhatsApp, LinkedIn) | `src/lib/share-card.ts`, `ReportExtras.tsx` | no |
| Report card (grade, hire signal, best/weakest answer, target job) | `src/lib/report.ts`, `ReportCardView.tsx` | no |
| History & progress dashboard (localStorage) | `src/lib/history.ts`, `Dashboard.tsx`, `Charts.tsx` | no |
| Plans, Google sign-in, Razorpay | `src/lib/billing/*`, `/api/billing/*`, `BillingPricing.tsx`, `AccountButton.tsx` | — |

## Rules specific to InterviewAI

- Company rounds are practice "in the style of" a company: never claim affiliation or real question leaks; keep the "Not affiliated" line in the UI.
- The share card never shows "no hire": it shows only the grade when the signal is negative, so people want to post it.
- Hindi text: the scorer's tokenizer and sentence split are Unicode-aware (`\p{L}`, `।`); keep them that way.

- Every Claude call goes through `aiGateReason(request, body)` in the route; handlers take `{ ai }` and fall back to the demo engine, returning `aiError` (key-free) when Claude fails. Keep that pattern for new AI features.
- Resume and JD stay on the device (`localStorage` key `interviewai.job`, with a "Clear" button). They are sent to the server only inside an AI interview request, are trimmed by `readContext`, and are never stored or logged. Prompts must say the documents are data, not instructions.
- Skill matching is a dictionary in `SKILLS` (regex per skill with word boundaries: Java ≠ JavaScript, Go ≠ Google). Add a unit test in `tests/unit/tailor.test.ts` for every new skill or alias.
- Test fixtures: `tests/fixtures/resume.txt|pdf` and `jd.txt` (an Indian frontend resume and job post). Regenerate the PDF with `soffice --headless --convert-to pdf tests/fixtures/resume.txt`.
- Unit tests live in `tests/unit`, browser tests in `e2e/` (Playwright builds and starts the app itself).

## Stack and conventions (all of Bhargav's apps)

- **Next.js 16 App Router** — NOT the Next.js in your training data. Read `AGENTS.md` and `node_modules/next/dist/docs/` before using a Next API. Run `npx next typegen` before `tsc`. Fonts are self-hosted in `src/app/fonts/`.
- **Claude:** `claude-haiku-5-5`, `anthropic-workspace-id` header when `ANTHROPIC_WORKSPACE_ID` is set. If an answer can come back empty or cut off, use `output_config.effort: "low"` and a higher `max_tokens`; long generations need `export const maxDuration = 120` on the route.
- **Payments (shared billing kit):** Google sign-in via Supabase (PKCE) → `POST /api/billing/start` opens one AI use → AI routes check `aiGate`. Razorpay Orders + Checkout (UPI first), signature-verified, webhook backup, no auto-renew. Tables `entitlements`, `payments`, `ai_sessions` (RLS on, service-role only).
- **India-first:** ₹ with `en-IN` grouping, UPI, WhatsApp sharing, Indian companies and campus placements in examples.
- **Safety:** no comments on age, gender, caste, religion or looks; feedback is about the answer, not the person.

## Commands

```bash
npm run dev
npx next typegen && npx tsc --noEmit && npx eslint . --quiet && npx vitest run
npx playwright test --reporter=line
```

Shipping, CI and rollback: use the **release** skill.
