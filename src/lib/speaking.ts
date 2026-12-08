/**
 * Speaking feedback for voice answers, computed on the device from the transcript and the
 * time the microphone was on: pace, filler words, repeated words. Speech-to-text often drops
 * "um" and "uh", so filler counts are a lower bound.
 */
export interface SpeechStats {
  words: number;
  seconds: number;
  /** Words per minute while the mic was on. */
  wpm: number;
  fillers: { word: string; count: number }[];
  fillerCount: number;
  /** Repeated back-to-back words ("the the", "I I"), a sign of restarts. */
  restarts: number;
}

const FILLERS: { word: string; re: RegExp }[] = [
  { word: "um / uh", re: /(?<![\p{L}])(?:u+m+|u+h+|e+r+m*|h+m+|a+h+)(?![\p{L}])/giu },
  { word: "like", re: /(?<!(?:would|i|you|we|they|to|feel|looks|look|something)\s)(?<![\p{L}])like(?![\p{L}])(?!\s(?:to|this|that))/giu },
  { word: "basically", re: /(?<![\p{L}])basically(?![\p{L}])/giu },
  { word: "actually", re: /(?<![\p{L}])actually(?![\p{L}])/giu },
  { word: "literally", re: /(?<![\p{L}])literally(?![\p{L}])/giu },
  { word: "you know", re: /(?<![\p{L}])you know(?![\p{L}])/giu },
  { word: "I mean", re: /(?<![\p{L}])i mean(?![\p{L}])/giu },
  { word: "kind of / sort of", re: /(?<![\p{L}])(?:kind|sort) of(?![\p{L}])/giu },
  { word: "so so", re: /(?<![\p{L}])so,? so(?![\p{L}])/giu },
  { word: "matlab", re: /(?<![\p{L}])(?:matlab|मतलब)(?![\p{L}])/giu },
  { word: "toh / to basically", re: /(?<![\p{L}])(?:toh|तो)(?![\p{L}])/giu },
  { word: "na / yaar", re: /(?<![\p{L}])(?:yaar|यार|na|ना)(?=[\s,.?!]|$)/giu },
];

export function speechStats(text: string, seconds: number): SpeechStats {
  const clean = text.trim();
  const tokens = clean.split(/\s+/).filter(Boolean);
  const fillers = FILLERS.map((f) => ({ word: f.word, count: (clean.match(f.re) ?? []).length })).filter((f) => f.count > 0);
  let restarts = 0;
  const lower = tokens.map((t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
  for (let i = 1; i < lower.length; i++) if (lower[i] && lower[i] === lower[i - 1] && lower[i].length > 0) restarts++;
  const secs = Math.max(1, Math.round(seconds));
  return {
    words: tokens.length,
    seconds: secs,
    wpm: Math.round((tokens.length / secs) * 60),
    fillers: fillers.sort((a, b) => b.count - a.count),
    fillerCount: fillers.reduce((a, f) => a + f.count, 0),
    restarts,
  };
}

/** Interviews sound natural at roughly 110–160 words a minute. */
export function paceLabel(wpm: number): { label: string; tone: "good" | "warn" } {
  if (wpm < 90) return { label: "Slow: add energy and fewer pauses", tone: "warn" };
  if (wpm < 110) return { label: "A little slow", tone: "good" };
  if (wpm <= 160) return { label: "Good pace", tone: "good" };
  if (wpm <= 185) return { label: "A little fast", tone: "warn" };
  return { label: "Too fast: slow down and pause between points", tone: "warn" };
}

export function speakingTips(s: SpeechStats): string[] {
  const tips: string[] = [];
  const perMin = s.fillerCount / Math.max(1, s.seconds / 60);
  if (s.wpm > 160) tips.push("Slow down a little: pause for a breath after each point.");
  if (s.wpm > 0 && s.wpm < 100) tips.push("Speak a bit faster and with more energy; plan your three points before you start.");
  if (perMin >= 4) tips.push(`Cut filler words (${s.fillers[0]?.word ?? "um"}): a short silent pause sounds more confident.`);
  if (s.restarts >= 3) tips.push("You restarted words several times: slow down at the start of each sentence.");
  if (s.words < 40) tips.push("Your answer was short: aim for 60–90 seconds with one example.");
  if (!tips.length) tips.push("Clear delivery: good pace and few fillers. Keep it up.");
  return tips;
}

/** Totals across all voice answers in an interview (null if none were spoken). */
export function combineStats(list: (SpeechStats | undefined)[]): SpeechStats | null {
  const xs = list.filter((s): s is SpeechStats => !!s && s.words > 0);
  if (!xs.length) return null;
  const words = xs.reduce((a, s) => a + s.words, 0);
  const seconds = xs.reduce((a, s) => a + s.seconds, 0);
  const map = new Map<string, number>();
  xs.forEach((s) => s.fillers.forEach((f) => map.set(f.word, (map.get(f.word) ?? 0) + f.count)));
  const fillers = [...map.entries()].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count);
  return {
    words,
    seconds,
    wpm: Math.round((words / Math.max(1, seconds)) * 60),
    fillers,
    fillerCount: fillers.reduce((a, f) => a + f.count, 0),
    restarts: xs.reduce((a, s) => a + s.restarts, 0),
  };
}
