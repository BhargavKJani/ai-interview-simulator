"use client";

import { useRef, useState } from "react";
import { RESUME_ACCEPT, readResumeFile } from "@/lib/resume-file";
import { MAX_JD, MAX_RESUME, type Profile } from "@/lib/tailor";

export interface JobDraft {
  resume: string;
  jd: string;
}

/**
 * "Practice for a real job": resume (PDF/TXT or pasted) + job description → match score,
 * matched and missing skills, and a switch to tailor the interview. Everything is read on the device.
 */
export function JobPanel({
  job,
  profile,
  enabled,
  onChange,
  onToggle,
  onClear,
}: {
  job: JobDraft;
  profile: Profile | null;
  enabled: boolean;
  onChange: (j: JobDraft) => void;
  onToggle: (on: boolean) => void;
  onClear: () => void;
}) {
  // Open by default whenever a saved resume or job is loaded, until the user toggles it.
  const [openChoice, setOpen] = useState<boolean | null>(null);
  const open = openChoice ?? Boolean(job.resume || job.jd);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      const text = await readResumeFile(file);
      onChange({ ...job, resume: text });
      setFileName(file.name);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const score = profile?.score ?? null;
  const tone = score === null ? "" : score >= 70 ? "text-emerald-300" : score >= 40 ? "text-amber-200" : "text-pink-300";

  return (
    <section className="glass mb-10 overflow-hidden" data-testid="job-panel">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 p-5 text-left"
        aria-expanded={open}
        data-testid="job-toggle"
      >
        <span className="text-2xl">🎯</span>
        <span className="flex-1">
          <span className="block font-semibold">
            Practice for a real job <span className="chip ml-2 text-cyan-200">New</span>
          </span>
          <span className="mt-0.5 block text-sm text-white/55">
            Add your resume and the job description. Questions are about <i>your</i> projects and what <i>this</i> job asks for.
          </span>
        </span>
        <span className="text-white/40">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="grid gap-5 border-t border-white/10 p-5 lg:grid-cols-[1fr_1fr_280px]">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="resume-text" className="text-xs font-semibold uppercase tracking-widest text-white/40">
                Your resume
              </label>
              <button type="button" onClick={() => fileRef.current?.click()} className="text-xs text-cyan-300 hover:underline" disabled={reading}>
                {reading ? "Reading…" : "📄 Upload PDF / TXT"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept={RESUME_ACCEPT}
                className="hidden"
                data-testid="resume-file"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </div>
            <textarea
              id="resume-text"
              data-testid="resume-text"
              className="h-44 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white/85 placeholder:text-white/30 focus:border-cyan-400/50 focus:outline-none"
              placeholder="Upload your resume, or paste its text here…"
              maxLength={MAX_RESUME}
              value={job.resume}
              onChange={(e) => onChange({ ...job, resume: e.target.value })}
            />
            {fileName && <p className="mt-1 text-xs text-white/40">Read from {fileName}</p>}
            {error && (
              <p className="mt-1 text-xs text-pink-300" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="jd-text" className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/40">
              Job description
            </label>
            <textarea
              id="jd-text"
              data-testid="jd-text"
              className="h-44 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white/85 placeholder:text-white/30 focus:border-cyan-400/50 focus:outline-none"
              placeholder="Paste the job post from Naukri, LinkedIn or the company site…"
              maxLength={MAX_JD}
              value={job.jd}
              onChange={(e) => onChange({ ...job, jd: e.target.value })}
            />
            <p className="mt-1 text-xs text-white/40">🔒 Read on your device. Sent to Claude only during an AI interview, never stored.</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" data-testid="job-match">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/40">Resume match</p>
            {score === null ? (
              <p className="mt-3 text-sm text-white/50">Add both your resume and the job description to see how well you match.</p>
            ) : (
              <>
                <p className={`mt-2 font-[family-name:var(--font-display)] text-4xl font-bold ${tone}`} data-testid="match-score">
                  {score}%
                </p>
                {profile?.title && <p className="text-sm text-white/60">{profile.title}</p>}
              </>
            )}
            {profile && profile.matched.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-white/45">You have</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {profile.matched.map((k) => (
                    <span key={k} className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-200">
                      ✓ {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {profile && profile.missing.length > 0 && (
              <div className="mt-3" data-testid="missing-skills">
                <p className="text-xs text-white/45">Missing on your resume</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {profile.missing.map((k) => (
                    <span key={k} className="rounded-full bg-pink-400/10 px-2 py-0.5 text-xs text-pink-200">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={enabled}
                disabled={!job.resume.trim() && !job.jd.trim()}
                onChange={(e) => onToggle(e.target.checked)}
                data-testid="job-enabled"
                className="h-4 w-4 accent-cyan-400"
              />
              Tailor my interview to this job
            </label>
            {(job.resume || job.jd) && (
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setFileName(null);
                  onClear();
                }}
                className="mt-3 text-xs text-white/40 hover:text-white/70">
                Clear resume and job
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
