"use client";

/** A 1080×1350 report-card image (fits WhatsApp status and LinkedIn), drawn on the device. */
export interface ShareCardData {
  overall: number;
  grade: string;
  /** Shown only when it's encouraging (a hire signal); never "no hire" on a card people share. */
  hireSignal: string;
  aiScored: boolean;
  roleTitle: string;
  difficulty: string;
  target?: string;
  company?: string;
  strengths: string[];
  questions: number;
  site: string;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = next;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ") !== lines.join(" ")) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "…");
  return lines;
}

export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData): void {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const sans = "'Space Grotesk', 'Geist', system-ui, sans-serif";

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#090a1a");
  bg.addColorStop(1, "#160b2e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, c: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(180, 160, 520, "rgba(34,211,238,0.25)");
  glow(950, 1150, 560, "rgba(236,72,153,0.22)");

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `600 34px ${sans}`;
  ctx.fillText("InterviewAI · Mock interview report", 80, 120);

  // Score ring
  const cx = W / 2;
  const cy = 420;
  const r = 190;
  ctx.lineWidth = 34;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, "#22d3ee");
  ring.addColorStop(0.5, "#8b5cf6");
  ring.addColorStop(1, "#ec4899");
  ctx.strokeStyle = ring;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0, Math.min(100, d.overall))) / 100);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 150px ${sans}`;
  ctx.fillText(String(d.overall), cx, cy + 40);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `500 34px ${sans}`;
  ctx.fillText("out of 100", cx, cy + 95);

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 54px ${sans}`;
  const positive = !/no hire/i.test(d.hireSignal);
  ctx.fillText(positive ? `Grade ${d.grade} · ${d.hireSignal}` : `Grade ${d.grade}`, cx, 720);

  ctx.fillStyle = "#a5f3fc";
  ctx.font = `600 42px ${sans}`;
  const roleLine = `${d.roleTitle} · ${d.difficulty}${d.company ? ` · ${d.company} round` : ""}`;
  wrap(ctx, roleLine, W - 160, 2).forEach((l, i) => ctx.fillText(l, cx, 800 + i * 54));
  let y = 800 + 54 * Math.min(2, wrap(ctx, roleLine, W - 160, 2).length) + 10;
  if (d.target) {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `500 36px ${sans}`;
    wrap(ctx, `🎯 Practising for ${d.target}`, W - 160, 1).forEach((l) => ctx.fillText(l, cx, y));
    y += 60;
  }

  ctx.textAlign = "left";
  if (d.strengths.length) {
    ctx.fillStyle = "#6ee7b7";
    ctx.font = `600 34px ${sans}`;
    ctx.fillText("Strengths", 100, y + 40);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `400 32px ${sans}`;
    let sy = y + 90;
    for (const s of d.strengths.slice(0, 2)) {
      for (const l of wrap(ctx, `✓ ${s}`, W - 200, 2)) {
        ctx.fillText(l, 100, sy);
        sy += 44;
      }
      sy += 8;
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `500 30px ${sans}`;
  ctx.fillText(`${d.questions} questions · ${d.aiScored ? "scored by AI" : "instant scoring"} · practise free at`, cx, H - 160);
  // Shrink the address until it fits the card.
  const host = d.site.replace(/^https?:\/\//, "");
  let size = 40;
  ctx.font = `700 ${size}px ${sans}`;
  while (ctx.measureText(host).width > W - 120 && size > 20) {
    size -= 2;
    ctx.font = `700 ${size}px ${sans}`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(host, cx, H - 95);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't create the image"))), "image/png"));
}
