import { questionHandler } from "@/lib/api-handlers";
import { aiGateReason } from "@/lib/billing/gate";

export async function POST(request: Request) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  // Claude is used only for a signed-in user with an open AI session (free uses or a paid plan).
  const gate = await aiGateReason(request, input);
  const { status, body } = await questionHandler(input, { ai: gate === "on" });
  return Response.json(body, { status, headers: { "x-ai-gate": gate } });
}
