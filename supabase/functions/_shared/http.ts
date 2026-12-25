import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import type { Mailchimp } from "./subscribe.ts";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

/** Answers preflight requests and turns anything thrown into a plain 500. */
export const serve = (name: string, handler: (req: Request) => Promise<Response>) =>
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
      return await handler(req);
    } catch (err) {
      console.error(`${name} error:`, err);
      return json({ error: "Unexpected error. Please try again." }, 500);
    }
  });

/** Returns a refusal unless the caller is a signed-in admin. */
export async function refuseNonAdmin(req: Request): Promise<Response | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  // A garbled token makes getClaims throw instead of returning an error.
  const claims = await supabase.auth.getClaims(authHeader.replace("Bearer ", "")).catch(() => null);
  if (!claims || claims.error || !claims.data?.claims) return json({ error: "Unauthorized" }, 401);

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) return json({ error: "Forbidden" }, 403);
  return null;
}

export function mailchimpConfig(): Mailchimp | null {
  const apiKey = Deno.env.get("MAILCHIMP_API_KEY");
  const audienceId = Deno.env.get("MAILCHIMP_AUDIENCE_ID");
  const server = Deno.env.get("MAILCHIMP_SERVER_PREFIX");
  if (!apiKey || !audienceId || !server) {
    console.error("Missing Mailchimp configuration");
    return null;
  }
  return { base: `https://${server}.api.mailchimp.com/3.0`, auth: `apikey ${apiKey}`, audienceId };
}
