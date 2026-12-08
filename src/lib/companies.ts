import type { Difficulty, Question, RoleId } from "./types";

/**
 * Company-style rounds for Indian campus and lateral hiring. These are practice rounds
 * in the publicly known *style* of each company's interviews; InterviewAI is not affiliated with them.
 */
export type CompanyId = "tcs" | "infosys" | "wipro" | "accenture" | "amazon" | "startup";
export type InterviewLang = "en" | "hinglish" | "hi";

export interface CompanyInfo {
  id: CompanyId;
  name: string;
  short: string;
  blurb: string;
  /** Interview style handed to Claude. */
  style: string;
}

export const COMPANIES: CompanyInfo[] = [
  {
    id: "tcs",
    name: "TCS-style",
    short: "TCS",
    blurb: "Campus TR + HR: OOP, DBMS, OS, SQL, your final-year project",
    style:
      "a TCS-style campus technical round followed by HR: CS fundamentals (OOP, DBMS, SQL, OS, networking basics, one language like C/Java/Python), " +
      "questions on the final-year project, and HR questions on relocation, shifts and willingness to learn new technologies",
  },
  {
    id: "infosys",
    name: "Infosys-style",
    short: "Infosys",
    blurb: "Fundamentals, simple coding logic, puzzles-style reasoning, HR",
    style:
      "an Infosys-style campus interview: programming fundamentals and simple coding logic explained aloud, OOP and DBMS, " +
      "a short reasoning question, and HR questions about learning agility and teamwork",
  },
  {
    id: "wipro",
    name: "Wipro-style",
    short: "Wipro",
    blurb: "Fresher technical basics, project deep-dive, communication, HR",
    style:
      "a Wipro-style fresher interview: technical basics in the candidate's main language, a project deep-dive, " +
      "communication and attitude, and HR questions about service agreements, relocation and shifts",
  },
  {
    id: "accenture",
    name: "Accenture-style",
    short: "Accenture",
    blurb: "Communication, client scenarios, behavioural, basics",
    style:
      "an Accenture-style interview: clear communication, client and teamwork scenarios, behavioural questions, " +
      "and basic technical questions about the candidate's projects and tools",
  },
  {
    id: "amazon",
    name: "Amazon-style",
    short: "Amazon",
    blurb: "Leadership Principles stories, problem solving, design for seniors",
    style:
      "an Amazon-style loop: behavioural questions mapped to Leadership Principles (customer obsession, ownership, dive deep, bias for action), " +
      "expecting STAR answers with data; problem solving explained step by step; and system design for mid/senior levels",
  },
  {
    id: "startup",
    name: "Startup-style",
    short: "Startup",
    blurb: "Ownership, speed, real product problems, culture fit",
    style:
      "an Indian product-startup interview (Razorpay/Zomato/CRED-like): ownership, shipping fast, debugging real production problems, " +
      "trade-offs with limited resources, and culture fit",
  },
];

export const LANGS: { id: InterviewLang; label: string; blurb: string }[] = [
  { id: "en", label: "English", blurb: "Standard interview English" },
  { id: "hinglish", label: "Hinglish", blurb: "Hindi + English mix, Roman script" },
  { id: "hi", label: "हिंदी", blurb: "Hindi (Devanagari)" },
];

export function getCompany(id: unknown): CompanyInfo | undefined {
  return COMPANIES.find((c) => c.id === id);
}

export function isLang(v: unknown): v is InterviewLang {
  return v === "en" || v === "hinglish" || v === "hi";
}

/** Speech codes for the browser: Hindi uses hi-IN; Hinglish is read and heard best as Indian English. */
export function speechLang(lang: InterviewLang): string {
  return lang === "hi" ? "hi-IN" : "en-IN";
}

/** Instruction for Claude about the language of questions and feedback. */
export function langInstruction(lang: InterviewLang): string {
  if (lang === "hinglish")
    return "Speak in natural Hinglish (Hindi and English mixed, Roman script), the way Indian interviewers often talk. Keep technical terms in English. Write feedback in simple Hinglish too.";
  if (lang === "hi")
    return "Ask in simple Hindi (Devanagari script), keeping technical terms in English. Write feedback in simple Hindi. The candidate may answer in Hindi, English or a mix; judge content, not language.";
  return "";
}

const q = (id: string, text: string, keywords: string[], hint: string): Question => ({ id, text, keywords, hint });

/** Fresher CS fundamentals asked in mass-recruiter technical rounds. */
const CAMPUS_TECH: Question[] = [
  q("camp-oop", "Explain the four pillars of OOP with a real example from your project.", ["encapsulation", "inheritance", "polymorphism", "abstraction", "class", "object"], "Name all four and tie each to your own code."),
  q("camp-dbms", "What is normalisation in DBMS? Explain 1NF, 2NF and 3NF with an example.", ["redundancy", "1nf", "2nf", "3nf", "dependency", "table"], "Use one small table (like students and courses) to show each step."),
  q("camp-sql", "Write a SQL query to find the second highest salary from an Employee table, and explain it.", ["select", "max", "order by", "limit", "subquery", "distinct"], "Give one approach with a subquery and one with ORDER BY … LIMIT/OFFSET."),
  q("camp-os", "What is the difference between a process and a thread? When would you use threads?", ["memory", "process", "thread", "context switch", "shared", "concurrency"], "Compare memory, cost of switching, and give one real use."),
  q("camp-project", "Tell me about your final-year project: the problem, your exact role, the tech stack and one challenge you solved.", ["problem", "role", "stack", "challenge", "result", "team"], "Be specific about what YOU did, not only the team."),
  q("camp-cn", "What happens when you type a website address into the browser and press Enter?", ["dns", "ip", "tcp", "http", "server", "response"], "Walk through DNS, TCP connection, HTTP request and rendering."),
];

const CAMPUS_HR: Question[] = [
  q("camp-hr-relocate", "Are you willing to relocate to any city in India and work in rotational shifts if the project needs it?", ["yes", "flexible", "learn", "team", "family", "opportunity"], "Be honest and positive; mention how you'd manage."),
  q("camp-hr-why", "Why do you want to join our company instead of a startup or higher studies?", ["learning", "training", "projects", "growth", "stability", "clients"], "Connect the company's strengths to your own goals."),
  q("camp-hr-5yr", "Where do you see yourself in five years?", ["skills", "role", "responsibility", "growth", "company", "learn"], "Show ambition that fits inside the company."),
];

const AMAZON_LP: Question[] = [
  q("amz-customer", "Tell me about a time you went beyond what was asked to solve a customer's problem.", ["customer", "situation", "action", "result", "data", "feedback"], "STAR format, with a number in the result."),
  q("amz-ownership", "Describe a time you took ownership of a problem that wasn't yours.", ["ownership", "initiative", "impact", "stakeholders", "result", "learned"], "Show why you stepped in and what changed because of you."),
  q("amz-dive", "Tell me about a time you used data to find the real cause of a problem.", ["data", "metrics", "root cause", "analysis", "fix", "result"], "Name the metric, how you dug in, and the fix."),
  q("amz-fail", "Tell me about a time you failed. What did you learn?", ["mistake", "impact", "learned", "changed", "honest", "result"], "Own it, then show what you do differently now."),
];

const STARTUP: Question[] = [
  q("su-prod", "Production is down at 2 a.m. and payments are failing. Walk me through what you do in the first 30 minutes.", ["logs", "rollback", "communicate", "metrics", "root cause", "postmortem"], "Stabilise first (rollback), communicate, then find the root cause."),
  q("su-ship", "Tell me about something you shipped fast with limited resources. What trade-offs did you make?", ["trade-off", "scope", "users", "quality", "speed", "result"], "Show what you cut, what you kept, and why."),
];

const ACCENTURE: Question[] = [
  q("acc-client", "A client keeps changing requirements a week before delivery. How do you handle it?", ["client", "communicate", "scope", "priority", "change request", "team"], "Stay calm, clarify impact, agree on priorities, document the change."),
  q("acc-team", "Tell me about a time you worked with a difficult team member.", ["listen", "conflict", "respect", "solution", "result", "team"], "Focus on what you did to resolve it, not blame."),
];

const HR_HINGLISH: Question[] = [
  q("hg-intro", "Apne baare mein batao: education, projects aur aap kis type ka kaam karna chahte ho?", ["education", "project", "skills", "goal", "experience", "interest"], "2 minute mein: background, best project, aur yeh role kyun."),
  q("hg-why", "Aap humari company kyun join karna chahte ho?", ["company", "learning", "growth", "projects", "skills", "culture"], "Company ki 1–2 baatein batao jo aapke goals se match karti hain."),
  q("hg-weak", "Apni ek weakness batao aur aap us par kaise kaam kar rahe ho?", ["weakness", "improve", "example", "practice", "feedback", "progress"], "Real weakness chuno aur uska improvement plan batao."),
  q("hg-relocate", "Kya aap relocate aur shifts mein kaam karne ke liye ready ho?", ["haan", "flexible", "family", "team", "adjust", "opportunity"], "Honest raho, positive tone rakho."),
  q("hg-conflict", "Kabhi team mein kisi se disagreement hua? Aapne kaise handle kiya?", ["team", "baat", "solution", "respect", "result", "listen"], "STAR format: situation, kya kiya, result."),
];

const HR_HINDI: Question[] = [
  q("hi-intro", "अपने बारे में बताइए: पढ़ाई, प्रोजेक्ट्स और आप किस तरह का काम करना चाहते हैं?", ["पढ़ाई", "प्रोजेक्ट", "skills", "लक्ष्य", "अनुभव", "रुचि"], "दो मिनट में: पृष्ठभूमि, सबसे अच्छा प्रोजेक्ट, और यह भूमिका क्यों।"),
  q("hi-why", "आप हमारी कंपनी क्यों जॉइन करना चाहते हैं?", ["कंपनी", "सीखना", "विकास", "प्रोजेक्ट", "skills", "करियर"], "कंपनी की एक-दो बातें बताइए जो आपके लक्ष्य से मेल खाती हैं।"),
  q("hi-weak", "अपनी एक कमज़ोरी बताइए और आप उस पर कैसे काम कर रहे हैं?", ["कमज़ोरी", "सुधार", "उदाहरण", "अभ्यास", "feedback", "प्रगति"], "असली कमज़ोरी चुनें और सुधार की योजना बताइए।"),
  q("hi-relocate", "क्या आप दूसरे शहर में जाने और शिफ़्ट में काम करने के लिए तैयार हैं?", ["हाँ", "तैयार", "परिवार", "टीम", "सीखना", "मौका"], "ईमानदार रहें और सकारात्मक बात करें।"),
  q("hi-conflict", "कभी टीम में किसी से असहमति हुई हो तो आपने उसे कैसे सुलझाया?", ["टीम", "बात", "समाधान", "सम्मान", "परिणाम", "सुनना"], "स्थिति, आपने क्या किया, और नतीजा बताइए।"),
];

/** Demo-engine questions for a company round and language, before the role's own bank. */
export function companyQuestions(company: CompanyId | undefined, role: RoleId, difficulty: Difficulty, lang: InterviewLang): Question[] {
  const hrBank = lang === "hinglish" ? HR_HINGLISH : lang === "hi" ? HR_HINDI : null;
  if (hrBank && (role === "hr" || company)) {
    // In Hindi/Hinglish the demo engine runs an HR round; Claude handles technical rounds in those languages.
    return hrBank;
  }
  switch (company) {
    case "tcs":
    case "infosys":
    case "wipro":
      return difficulty === "senior" ? [CAMPUS_TECH[4], ...CAMPUS_HR.slice(1)] : [CAMPUS_TECH[0], CAMPUS_TECH[1], CAMPUS_TECH[4], CAMPUS_TECH[2], CAMPUS_TECH[3], CAMPUS_HR[0], CAMPUS_TECH[5], CAMPUS_HR[1]];
    case "accenture":
      return [ACCENTURE[0], CAMPUS_TECH[4], ACCENTURE[1], CAMPUS_HR[1], CAMPUS_HR[2]];
    case "amazon":
      return AMAZON_LP;
    case "startup":
      return [...STARTUP, AMAZON_LP[1]];
    default:
      return [];
  }
}
