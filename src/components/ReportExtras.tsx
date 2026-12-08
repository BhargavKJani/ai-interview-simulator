"use client";

import { useMemo, useRef, useState } from "react";
import { getCompany } from "@/lib/companies";
import type { PrepPlan } from "@/lib/prep";
import { buildReport } from "@/lib/report";
import { getRole } from "@/lib/roles";
import { canvasToBlob, drawShareCard } from "@/lib/share-card";
import { SITE } from "@/lib/site";
import { combineStats, paceLabel, speakingTips } from "@/lib/speaking";
import type { InterviewSession } from "@/lib/types";

/** Below the report card: speaking feedback, the 7-day prep plan and share buttons. */
export function ReportExtras({
  session,
  onMakePlan,
}: {
  session: InterviewSession;
  onMakePlan: () => Promise<{ plan: PrepPlan; notice?: string | null }>;
}) {
  const report = useMemo(() => buildReport(session), [session]);
  const speaking = useMemo(() => combineStats(session.turns.map((t) => t.speech)), [session]);
  const [plan, setPlan] = useState<PrepPlan | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [planNote, setPlanNote] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const role = getRole(session.role);
  const company = getCompany(session.company);
  const shareText = `I scored ${report.overall}/100 (grade ${report.grade}) in a ${company ? `${company.name} ` : ""}${role?.title ?? ""} mock interview on InterviewAI. Practise free: ${SITE.url}`;

  const makePlan = async () => {
    setPlanBusy(true);
    setPlanNote(null);
    try {
      const r = await onMakePlan();
      setPlan(r.plan);
      if (r.notice) setPlanNote(r.notice);
    } catch (e) {
      setPlanNote((e as Error).message);
    } finally {
      setPlanBusy(false);
    }
  };

  const image = async (): Promise<Blob> => {
    const c = canvasRef.current!;
    drawShareCard(c, {
      overall: report.overall,
      grade: report.grade,
      hireSignal: report.hireSignal,
      aiScored: session.mode === "ai",
      roleTitle: role?.title ?? session.role,
      difficulty: session.difficulty,
      target: session.target?.title,
      company: company?.short,
      strengths: report.topStrengths,
      questions: session.turns.length,
      site: SITE.url,
    });
    return canvasToBlob(c);
  };

  const shareImage = async () => {
    setShareMsg(null);
    try {
      const blob = await image();
      const file = new File([blob], "interviewai-report.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "interviewai-report.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setShareMsg("Image downloaded. Attach it to your WhatsApp status or LinkedIn post.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setShareMsg((e as Error).message);
    }
  };

  const planText = plan
    ? `*My 7-day interview plan* (InterviewAI)\n${plan.summary}\n\n${plan.days.map((d) => `*Day ${d.day}: ${d.focus}*\n${d.tasks.map((t) => `☐ ${t}`).join("\n")}`).join("\n\n")}\n\n${SITE.url}`.slice(0, 3800)
    : "";

  return (
    <div className="mt-8 grid gap-6">
      {speaking && (
        <section className="glass p-6" data-testid="speaking-summary">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-white/40">How you spoke</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Stat label="Pace" value={`${speaking.wpm} wpm`} sub={paceLabel(speaking.wpm).label} warn={paceLabel(speaking.wpm).tone === "warn"} />
            <Stat
              label="Filler words"
              value={String(speaking.fillerCount)}
              sub={speaking.fillers.length ? speaking.fillers.slice(0, 3).map((f) => `${f.word} ×${f.count}`).join(", ") : "None caught"}
              warn={speaking.fillerCount / Math.max(1, speaking.seconds / 60) >= 4}
            />
            <Stat label="Words spoken" value={String(speaking.words)} sub={`${Math.round(speaking.seconds / 60) || "<1"} min of talking`} />
          </div>
          <ul className="mt-4 space-y-1 text-sm text-white/70">
            {speakingTips(speaking).map((t) => (
              <li key={t}>→ {t}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-white/35">Speech-to-text often skips &quot;um&quot; and &quot;uh&quot;, so the real filler count may be higher.</p>
        </section>
      )}

      <section className="glass p-6" data-testid="prep-plan">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-white/40">Your 7-day prep plan</h3>
            <p className="mt-1 text-sm text-white/60">A day-by-day plan for your weak spots{session.target ? " and the job's missing skills" : ""}, 1–2 hours a day.</p>
          </div>
          {!plan && (
            <button className="btn-neon" onClick={() => void makePlan()} disabled={planBusy} data-testid="make-plan">
              {planBusy ? "Writing your plan…" : "Make my 7-day plan"}
            </button>
          )}
        </div>
        {planNote && <p className="mt-3 text-sm text-amber-200">{planNote}</p>}
        {plan && (
          <div className="mt-5">
            <p className="text-white/80">
              {plan.summary} <span className="chip ml-1 !py-0 text-xs">{plan.mode === "ai" ? "✨ By Claude" : "⚡ Quick plan"}</span>
            </p>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {plan.days.map((d) => (
                <li key={d.day} className="rounded-xl border border-white/10 bg-white/[0.03] p-4" data-testid="plan-day">
                  <p className="text-xs uppercase tracking-widest text-cyan-300">Day {d.day}</p>
                  <p className="mt-1 font-semibold">{d.focus}</p>
                  <ul className="mt-2 space-y-1 text-sm text-white/70">
                    {d.tasks.map((t) => (
                      <li key={t}>☐ {t}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <a className="btn-ghost mt-4 inline-flex" href={`https://wa.me/?text=${encodeURIComponent(planText)}`} target="_blank" rel="noreferrer" data-testid="plan-whatsapp">
              Send plan to my WhatsApp
            </a>
          </div>
        )}
      </section>

      <section className="glass p-6" data-testid="share-report">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-white/40">Share your score</h3>
        <p className="mt-1 text-sm text-white/60">A report-card image for WhatsApp status, Instagram or LinkedIn.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="btn-neon" onClick={() => void shareImage()} data-testid="share-image">
            Share image
          </button>
          <a className="btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" data-testid="share-whatsapp">
            WhatsApp
          </a>
          <a className="btn-ghost" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE.url)}`} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </div>
        {shareMsg && <p className="mt-3 text-sm text-white/60" role="status">{shareMsg}</p>}
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" data-testid="share-canvas" />
      </section>
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs text-white/45">{label}</p>
      <p className={`mt-1 font-[family-name:var(--font-display)] text-3xl font-bold ${warn ? "text-amber-200" : "text-white"}`}>{value}</p>
      <p className="mt-1 text-xs text-white/55">{sub}</p>
    </div>
  );
}
