import { billingDeps, billingOff, readJSON } from "@/lib/billing/deps";
import { bearer, orderHandler } from "@/lib/billing/handlers";

/** A short, secret-free code shown to the user so setup problems can be diagnosed without the logs. */
function errorCode(message: string): string {
  const rzp = /^Razorpay order failed \((\d+)\)/.exec(message);
  if (rzp) return rzp[1] === "401" ? "RZP-AUTH" : `RZP-${rzp[1]}`;
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(message)) return "NET";
  if (/invalid api key|jwt|apikey|unauthor/i.test(message)) return "DB-KEY";
  if (/relation .* does not exist|schema cache|could not find the table/i.test(message)) return "DB-SCHEMA";
  if (/violates|foreign key|payments_user_id/i.test(message)) return "DB-USER";
  return "OTHER";
}

export async function POST(request: Request) {
  const d = billingDeps();
  if (!d) return billingOff();
  try {
    const { status, body } = await orderHandler(d, bearer(request.headers.get("authorization")), await readJSON(request));
    return Response.json(body, { status });
  } catch (err) {
    const message = (err as Error).message;
    const code = errorCode(message);
    console.error(`[billing] order failed (${code}):`, message);
    return Response.json({ error: `Could not start the payment. Please try again. (code ${code})`, code }, { status: 502 });
  }
}
