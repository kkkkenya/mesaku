// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { BACKUP_MODEL, cleanBody, cleanDraft, DEFAULT_MODEL, draftPost } from "../../supabase/functions/_shared/draft";

const raw = {
  event: { title: "CAD day \u2014 Friday", description: "Bring a laptop.", venue: "Lab", starts_at: "2027-01-08T14:00", rsvp_url: "https://forms.gle/abc" },
  announcement: { title: "CAD day", description: "Friday.", tag: "Event" },
  newsletter: { subject: "CAD day", preview_text: "Friday", body: "<h2>CAD</h2>\nHi" },
  whatsapp: "*CAD day*",
  missing: [],
};
const notes = "CAD day Friday 2pm. Sign up: https://forms.gle/abc.";
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("Gemini drafts", () => {
  it("keeps facts from the notes and removes long dashes", () => {
    const draft = cleanDraft(raw as never, notes);
    expect(draft.event).toMatchObject({ title: "CAD day, Friday", starts_at: "2027-01-08T14:00", rsvp_url: "https://forms.gle/abc" });
    expect(draft.missing).toEqual([]);
  });

  it("drops a link that was not in the notes and says so", () => {
    const draft = cleanDraft({ ...raw, event: { ...raw.event, rsvp_url: "https://made-up.example" } } as never, notes);
    expect(draft.event.rsvp_url).toBe("");
    expect(draft.missing[0]).toMatch(/sign-up link/);
  });

  it("drops a date that is not a real date and an unknown tag", () => {
    const draft = cleanDraft({ ...raw, event: { ...raw.event, starts_at: "2027-13-40T14:00" }, announcement: { ...raw.announcement, tag: "Hot" } } as never, notes);
    expect([draft.event.starts_at, draft.announcement.tag]).toEqual(["", "Announcement"]);
  });

  it("strips scripts, styles and unknown links from the newsletter", () => {
    const html = cleanBody('<h2 style="x">A</h2><script>bad()</script><a href="https://evil.example">x</a> <a href="https://forms.gle/abc">Join</a>', ["https://forms.gle/abc"]);
    expect(html).not.toMatch(/<script|style|evil/);
    expect(html).toContain('<a href="https://forms.gle/abc">Join</a>');
  });

  it("sends the poster, asks Google not to store it, and reads the reply", async () => {
    const request = vi.fn().mockResolvedValue(reply({ steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: JSON.stringify(raw) }] }] }));
    const { draft } = await draftPost({ notes, today: "Friday", image: { data: "AAAA", mime: "image/jpeg" } }, "k", undefined, request);
    expect(draft?.announcement.title).toBe("CAD day");
    const sent = JSON.parse(request.mock.calls[0][1].body);
    expect(sent.store).toBe(false);
    expect(sent.input[1]).toEqual({ type: "image", data: "AAAA", mime_type: "image/jpeg" });
    expect(request.mock.calls[0][0]).not.toContain("k=");
  });

  it.each([[429, /limit/], [403, /key/], [500, /not answering/]])("explains a %s from Gemini", async (status, message) => {
    const { error } = await draftPost({ notes, today: "Friday" }, "k", undefined, vi.fn().mockResolvedValue(reply({}, status)));
    expect(error).toMatch(message);
  });

  it("explains a timeout", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("slow", "TimeoutError"));
    expect((await draftPost({ notes, today: "Friday" }, "k", undefined, request)).error).toMatch(/too long/);
  });

  it("copes with a reply that is not JSON", async () => {
    const request = vi.fn().mockImplementation(async () => reply({ steps: [{ type: "model_output", content: [{ type: "text", text: "Sorry" }] }] }));
    expect((await draftPost({ notes, today: "Friday" }, "k", undefined, request)).error).toMatch(/could not be read/);
  });

  const good = () => reply({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(raw) }] }] });
  const modelsAsked = (request: ReturnType<typeof vi.fn>) => request.mock.calls.map((c) => JSON.parse(c[1].body).model);

  it("switches to the backup model when the first is busy", async () => {
    const request = vi.fn().mockResolvedValueOnce(reply({}, 503)).mockResolvedValueOnce(good());
    expect((await draftPost({ notes, today: "Friday" }, "k", undefined, request)).draft?.event.title).toBe("CAD day, Friday");
    expect(modelsAsked(request)).toEqual([DEFAULT_MODEL, BACKUP_MODEL]);
  });

  it("does not try again when the key is refused", async () => {
    const request = vi.fn().mockResolvedValue(reply({}, 403));
    await draftPost({ notes, today: "Friday" }, "k", undefined, request);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("keeps line breaks and only the four most important gaps", () => {
    const draft = cleanDraft({ ...raw, whatsapp: ["*CAD day*", "Friday 2pm"], newsletter: { ...raw.newsletter, body: ["<h2>CAD</h2>", "Hi"] }, missing: ["a", "b", "c", "d", "e"] } as never, notes);
    expect([draft.whatsapp, draft.missing.length]).toEqual(["*CAD day*\nFriday 2pm", 4]);
    // The sign-up link was left out of the message, so it is added.
    expect(draft.newsletter.body).toBe('<h2>CAD</h2>\n\nHi\n\n<a href="https://forms.gle/abc">Sign up here</a>');
  });
});
