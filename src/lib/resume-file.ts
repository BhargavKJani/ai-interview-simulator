import { cleanText, MAX_RESUME } from "./tailor";

export const RESUME_ACCEPT = ".pdf,.txt,.md,application/pdf,text/plain";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

/** Text of a resume file (PDF or plain text), read on the device. Nothing is uploaded. */
export async function readResumeFile(file: Blob & { name?: string }): Promise<string> {
  if (file.size > MAX_RESUME_BYTES) throw new Error("That file is over 5 MB. Try a smaller PDF or paste the text.");
  const name = (file.name ?? "").toLowerCase();
  const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
  let text: string;
  if (isPdf) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const out = await extractText(pdf, { mergePages: true });
    text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
  } else if (file.type.startsWith("text/") || /\.(txt|md)$/.test(name) || !file.type) {
    text = await file.text();
  } else {
    throw new Error("Please upload a PDF or a .txt file, or paste your resume text.");
  }
  text = cleanText(text, MAX_RESUME);
  if (text.length < 40) throw new Error("Couldn't read text from that file (is it a scanned image?). Paste your resume text instead.");
  return text;
}
