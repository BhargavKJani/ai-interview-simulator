import { billingDeps } from "./deps";
import { aiAllowed, bearer } from "./handlers";

/**
 * Whether this AI request may call Claude: a key is set, payments are configured, and the
 * signed-in caller has an open AI session with calls left. Otherwise the route uses its demo engine.
 */
export async function aiGate(request: Request, body: unknown): Promise<boolean> {
  return (await aiGateReason(request, body)) === "on";
}

/** Why Claude is or isn't used for this request: "on", "no-key", "no-billing", "no-session" or "session-rejected". */
export async function aiGateReason(request: Request, body: unknown): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return "no-key";
  const deps = billingDeps();
  if (!deps) return "no-billing";
  const session = (body as { session?: unknown } | null)?.session;
  if (!session) return "no-session";
  const ok = await aiAllowed(deps, bearer(request.headers.get("authorization")), session).catch(() => false);
  return ok ? "on" : "session-rejected";
}
