import { json, mailchimpConfig, serve } from "../_shared/http.ts";
import { isEmail, subscribeMember } from "../_shared/subscribe.ts";

// Best effort: each running copy of the function counts for itself.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 8;
const tries = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  const recent = (tries.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  if (tries.size > 5000) tries.clear();
  tries.set(ip, recent);
  return recent.length > MAX_TRIES;
}

serve("subscribe-mailchimp", async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const payload = await req.json().catch(() => ({}));
  // Hidden field that only bots fill in; let them think it worked.
  if (payload?.website) return json({ success: true });

  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!isEmail(email)) return json({ error: "Please enter a valid email address." }, 400);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);

  const mc = mailchimpConfig();
  if (!mc) return json({ error: "Server configuration error." }, 500);

  const { status, body } = await subscribeMember(email, mc);
  return json(body, status);
});
