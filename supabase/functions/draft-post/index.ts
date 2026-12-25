import { DEFAULT_MODEL, draftPost } from "../_shared/draft.ts";
import { json, refuseNonAdmin, serve } from "../_shared/http.ts";

const MAX_IMAGE_CHARS = 6_000_000;

serve("draft-post", async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const refusal = await refuseNonAdmin(req);
  if (refusal) return refusal;

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return json({ error: "Gemini is not set up yet. You can still fill everything in yourself." }, 503);

  const payload = await req.json().catch(() => ({}));
  const notes = String(payload?.notes ?? "").trim();
  const data = typeof payload?.image?.data === "string" ? payload.image.data : "";
  const mime = String(payload?.image?.mime ?? "");
  if (!notes && !data) return json({ error: "Add some notes or a poster first." }, 400);
  if (notes.length > 8000) return json({ error: "Those notes are too long. Keep them under 8,000 characters." }, 400);
  if (data && (data.length > MAX_IMAGE_CHARS || !/^image\/(jpeg|png|webp)$/.test(mime))) {
    return json({ error: "That poster can't be read. Use a JPG or PNG under 4 MB." }, 400);
  }

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });
  const { draft, error } = await draftPost(
    { notes, today, image: data ? { data, mime } : undefined },
    apiKey,
    Deno.env.get("GEMINI_MODEL") || DEFAULT_MODEL,
  );
  return draft ? json({ draft }) : json({ error }, 502);
});
