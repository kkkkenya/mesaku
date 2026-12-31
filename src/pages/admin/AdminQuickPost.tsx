import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Copy, ImagePlus, Loader2, Mail, PenLine, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { Draft } from "../../../supabase/functions/_shared/draft";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import OnSiteNow from "@/components/admin/OnSiteNow";
import { supabase } from "@/integrations/supabase/client";
import { isPastEvent } from "@/lib/archive";
import { isoToNairobiInput, nairobiInputToIso } from "@/lib/eventTime";
import { callFunction } from "@/lib/functions";
import { shrinkImage, toBase64 } from "@/lib/image";
import { loadNewsletterDraft, saveNewsletterDraft } from "@/lib/newsletterDraft";
import { uploadFile } from "@/lib/storage";

const NOTES_KEY = "mesa_quick_post_notes";
const DRAFT_KEY = "mesa_quick_post_draft";
const KINDS = [
  { id: "event", label: "Event" },
  { id: "announcement", label: "Announcement" },
  { id: "newsletter", label: "Newsletter" },
] as const;
type Kind = (typeof KINDS)[number]["id"];

const EMPTY: Draft = {
  event: { title: "", description: "", venue: "", starts_at: "", rsvp_url: "" },
  announcement: { title: "", description: "", tag: "Announcement" },
  newsletter: { subject: "", preview_text: "", body: "" },
  whatsapp: "",
  missing: [],
};

const inputCls =
  "w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-colors";
const areaCls = `${inputCls} h-auto py-3 leading-relaxed`;
const cardCls = "bg-white rounded-xl border border-slate-200 shadow-sm p-5 md:p-6 space-y-4";
const primaryCls =
  "inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-brand text-brand-foreground font-bold hover:opacity-90 transition-opacity disabled:opacity-60";
const secondaryCls =
  "inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg border-2 border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition-colors disabled:opacity-60";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</span>
    {children}
  </label>
);

/** Drafts take a while to write, so a refresh or a closed tab must not lose them. */
const savedDraft = (): Draft | null => {
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    return kept?.event && kept?.announcement && kept?.newsletter ? { ...EMPTY, ...kept } : null;
  } catch {
    return null;
  }
};

const today = () => isoToNairobiInput(new Date().toISOString()).slice(0, 10);

export default function AdminQuickPost() {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState(() => localStorage.getItem(NOTES_KEY) ?? "");
  const [poster, setPoster] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState("");
  const [kinds, setKinds] = useState<Kind[]>(["event", "announcement"]);
  const [draft, setDraft] = useState<Draft | null>(savedDraft);
  const [busy, setBusy] = useState<"drafting" | "publish" | "save" | null>(null);
  const [done, setDone] = useState<"published" | "saved" | null>(null);
  // What is already stored, so trying again after a dropped connection never posts twice.
  const stored = useRef<{ posterUrl?: string; eventId?: string; announcementId?: string }>({});

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_KEY, notes);
    } catch {
      // Not remembered, still usable.
    }
  }, [notes]);

  useEffect(() => {
    try {
      if (draft && !done) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Not remembered, still usable.
    }
  }, [draft, done]);

  useEffect(() => {
    if (!poster) return setPosterPreview("");
    const url = URL.createObjectURL(poster);
    setPosterPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [poster]);

  const has = (kind: Kind) => kinds.includes(kind);
  const edit = <K extends Kind>(kind: K, change: Partial<Draft[K]>) =>
    setDraft((d) => d && { ...d, [kind]: { ...(d[kind] as object), ...change } });

  const addPoster = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPoster(await shrinkImage(file));
      stored.current.posterUrl = undefined;
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const writeDraft = async () => {
    setBusy("drafting");
    try {
      const image = poster ? { data: await toBase64(poster), mime: poster.type } : undefined;
      const { data, error } = await callFunction<{ draft: Draft }>("draft-post", { body: { notes: notes.trim(), image } });
      if (data?.draft) setDraft(data.draft);
      else toast.error(error ?? "No draft came back. Please try again.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const problem = (publish: boolean): string | null => {
    if (!draft) return null;
    if (!kinds.length) return "Tick at least one thing to post.";
    if (has("event")) {
      if (!draft.event.title.trim()) return "The event needs a title.";
      if (publish && !draft.event.starts_at) return "Set the event's date and time.";
      if (publish && isPastEvent(nairobiInputToIso(draft.event.starts_at))) return "That event date is in the past.";
      if (draft.event.rsvp_url && !/^https?:\/\//.test(draft.event.rsvp_url.trim())) return "The sign-up link must start with https://";
    }
    if (has("announcement") && (!draft.announcement.title.trim() || !draft.announcement.description.trim())) {
      return "The announcement needs a title and a message.";
    }
    return null;
  };

  const store = async (publish: boolean) => {
    if (!draft) return;
    const issue = problem(publish);
    if (issue) return void toast.error(issue);
    setBusy(publish ? "publish" : "save");
    try {
      const saved = stored.current;
      if (poster && !saved.posterUrl) {
        const url = await uploadFile("media", poster, "events");
        if (!url) throw new Error("The poster did not upload, so nothing was posted. Please try again.");
        saved.posterUrl = url;
      }
      if (has("event")) {
        const row = {
          title: draft.event.title.trim(),
          description: draft.event.description.trim() || null,
          venue: draft.event.venue.trim() || null,
          rsvp_url: draft.event.rsvp_url.trim() || null,
          event_date: nairobiInputToIso(draft.event.starts_at),
          poster_url: saved.posterUrl ?? null,
          status: publish ? "published" : "draft",
        };
        const { data, error } = saved.eventId
          ? await supabase.from("events").update(row).eq("id", saved.eventId).select("id").single()
          : await supabase.from("events").insert(row).select("id").single();
        if (error) throw new Error(`The event was not saved: ${error.message}`);
        saved.eventId = data.id;
      }
      if (has("announcement")) {
        const row = {
          title: draft.announcement.title.trim(),
          description: draft.announcement.description.trim(),
          tag: draft.announcement.tag,
          date: today(),
          published: publish,
        };
        const { data, error } = saved.announcementId
          ? await supabase.from("announcements").update(row).eq("id", saved.announcementId).select("id").single()
          : await supabase.from("announcements").insert(row).select("id").single();
        if (error) throw new Error(`${has("event") ? "The event is saved, but the" : "The"} announcement was not: ${error.message}`);
        saved.announcementId = data.id;
      }
      setDone(publish ? "published" : "saved");
      setNotes("");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const openNewsletter = () => {
    if (!draft) return;
    const unsent = loadNewsletterDraft();
    if ((unsent.subject || unsent.body) && !confirm(`Replace the unsent newsletter "${unsent.subject || "Untitled"}"?`)) return;
    saveNewsletterDraft({
      campaignName: `${draft.newsletter.subject || "Newsletter"} ${today()}`.trim(),
      subject: draft.newsletter.subject,
      previewText: draft.newsletter.preview_text,
      body: draft.newsletter.body,
      imageUrl: stored.current.posterUrl ?? "",
    });
    navigate("/admin/newsletter");
  };

  const copyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(draft?.whatsapp ?? "");
      toast.success("Copied. Paste it into the WhatsApp group.");
    } catch {
      toast.error("Copying was blocked. Select the text and copy it yourself.");
    }
  };

  const startOver = () => {
    stored.current = {};
    setDraft(null);
    setPoster(null);
    setDone(null);
  };

  const posts = has("event") || has("announcement");

  if (done && draft) {
    return (
      <div className="max-w-2xl">
        <AdminPageHeader title="Quick Post" breadcrumb="Quick Post" />
        <div className={cardCls} role="status">
          <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-slate-900">
            <CheckCircle2 className="h-6 w-6 text-brand" /> {done === "published" ? "It's live" : "Saved as a draft"}
          </h2>
          <ul className="space-y-2 text-sm text-slate-700">
            {has("event") && (
              <li>
                Event: <Link to={done === "published" ? "/events" : "/admin/events"} className="font-semibold text-brand underline">{draft.event.title}</Link>
              </li>
            )}
            {has("announcement") && (
              <li>
                Announcement: <Link to={done === "published" ? "/announcements" : "/admin/announcements"} className="font-semibold text-brand underline">{draft.announcement.title}</Link>
              </li>
            )}
          </ul>
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
            {has("newsletter") && (
              <button type="button" onClick={openNewsletter} className={primaryCls}>
                <Mail className="h-4 w-4" /> Finish the newsletter
              </button>
            )}
            {draft.whatsapp && (
              <button type="button" onClick={copyWhatsApp} className={secondaryCls}>
                <Copy className="h-4 w-4" /> Copy WhatsApp message
              </button>
            )}
            <button type="button" onClick={startOver} className={secondaryCls}>Post something else</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid max-w-6xl gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
    <div className="min-w-0 space-y-6">
      <AdminPageHeader
        title="Quick Post"
        breadcrumb="Quick Post"
        subtitle="Paste your notes or add the poster once. Check the drafts, then publish them together."
      />

      <section className={cardCls}>
        <Field label="What's happening?">
          <textarea
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onPaste={(e) => {
              const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
              if (file) {
                e.preventDefault();
                addPoster(file);
              }
            }}
            placeholder="CAD workshop this Friday 2pm at the graduate school lab. Bring a laptop. Sign up: https://forms.gle/..."
            className={areaCls}
          />
        </Field>

        <div className="flex items-center gap-4">
          <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Poster" onChange={(e) => { addPoster(e.target.files?.[0]); e.target.value = ""; }} />
          {posterPreview && <img src={posterPreview} alt="Your poster" className="h-20 w-20 rounded-lg border border-slate-200 object-cover" />}
          <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border-2 border-dashed border-brand text-brand text-sm font-semibold hover:bg-brand-soft">
            <ImagePlus className="h-4 w-4" /> {poster ? "Change poster" : "Add poster"}
          </button>
          {poster && (
            <button type="button" aria-label="Remove poster" onClick={() => { setPoster(null); stored.current.posterUrl = undefined; }} className="h-11 w-11 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-slate-700 mb-2">Post it as</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map(({ id, label }) => (
              <label key={id} className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                <input type="checkbox" checked={has(id)} onChange={() => setKinds((k) => (k.includes(id) ? k.filter((x) => x !== id) : [...k, id]))} className="h-4 w-4 accent-brand" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" onClick={writeDraft} disabled={busy !== null || (!notes.trim() && !poster)} className={primaryCls}>
            {busy === "drafting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy === "drafting" ? "Writing drafts" : draft ? "Write it again" : "Write it for me"}
          </button>
          {draft && (
            <button type="button" onClick={() => { if (confirm("Clear these drafts and start again?")) startOver(); }} disabled={busy !== null} className={secondaryCls}>
              Start over
            </button>
          )}
          {!draft && (
            <button type="button" onClick={() => setDraft(EMPTY)} disabled={busy !== null} className={secondaryCls}>
              <PenLine className="h-4 w-4" /> Fill it in myself
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Gemini reads your notes and poster to write the drafts. Leave out private details. Nothing goes live until you publish.
        </p>
      </section>

      {draft && (
        <>
          {draft.missing.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" /> Check before you post</p>
              <ul className="mt-2 list-disc pl-6 space-y-1">{draft.missing.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
          )}

          {has("event") && (
            <section className={cardCls} aria-label="Event">
              <h2 className="font-heading text-lg font-bold text-slate-900">Event</h2>
              <Field label="Event title"><input className={inputCls} value={draft.event.title} onChange={(e) => edit("event", { title: e.target.value })} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Date and time"><input type="datetime-local" className={inputCls} value={draft.event.starts_at} onChange={(e) => edit("event", { starts_at: e.target.value })} /></Field>
                <Field label="Venue"><input className={inputCls} value={draft.event.venue} onChange={(e) => edit("event", { venue: e.target.value })} /></Field>
              </div>
              <Field label="Event description"><textarea rows={4} className={areaCls} value={draft.event.description} onChange={(e) => edit("event", { description: e.target.value })} /></Field>
              <Field label="Sign-up link (optional)"><input type="url" className={inputCls} placeholder="https://forms.gle/..." value={draft.event.rsvp_url} onChange={(e) => edit("event", { rsvp_url: e.target.value })} /></Field>
            </section>
          )}

          {has("announcement") && (
            <section className={cardCls} aria-label="Announcement">
              <h2 className="font-heading text-lg font-bold text-slate-900">Announcement</h2>
              <div className="grid sm:grid-cols-[1fr_180px] gap-4">
                <Field label="Announcement title"><input className={inputCls} value={draft.announcement.title} onChange={(e) => edit("announcement", { title: e.target.value })} /></Field>
                <Field label="Tag">
                  <select className={inputCls} value={draft.announcement.tag} onChange={(e) => edit("announcement", { tag: e.target.value as Draft["announcement"]["tag"] })}>
                    {["Announcement", "Event", "News", "Update"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Announcement message"><textarea rows={4} className={areaCls} value={draft.announcement.description} onChange={(e) => edit("announcement", { description: e.target.value })} /></Field>
            </section>
          )}

          {has("newsletter") && (
            <section className={cardCls} aria-label="Newsletter">
              <h2 className="font-heading text-lg font-bold text-slate-900">Newsletter</h2>
              <Field label="Subject"><input className={inputCls} value={draft.newsletter.subject} onChange={(e) => edit("newsletter", { subject: e.target.value })} /></Field>
              <Field label="Newsletter message"><textarea rows={8} className={areaCls} value={draft.newsletter.body} onChange={(e) => edit("newsletter", { body: e.target.value })} /></Field>
              <p className="text-sm text-slate-500">You preview, test and send it from the Newsletter page. Nothing is emailed from here.</p>
            </section>
          )}

          {draft.whatsapp && (
            <section className={cardCls} aria-label="WhatsApp">
              <h2 className="font-heading text-lg font-bold text-slate-900">WhatsApp message</h2>
              <textarea aria-label="WhatsApp message" rows={7} className={areaCls} value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} />
              <button type="button" onClick={copyWhatsApp} className={secondaryCls}><Copy className="h-4 w-4" /> Copy message</button>
            </section>
          )}

          <div className="sticky bottom-0 -mx-4 md:mx-0 flex flex-col sm:flex-row gap-3 border-t border-slate-200 bg-admin-bg px-4 md:px-0 py-4">
            {posts ? (
              <>
                <button type="button" onClick={() => store(true)} disabled={busy !== null} className={`${primaryCls} sm:flex-1`}>
                  {busy === "publish" && <Loader2 className="h-4 w-4 animate-spin" />}
                  Publish {[has("event") && "event", has("announcement") && "announcement"].filter(Boolean).join(" and ")}
                </button>
                <button type="button" onClick={() => store(false)} disabled={busy !== null} className={secondaryCls}>
                  {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />} Save as draft
                </button>
              </>
            ) : (
              has("newsletter") && (
                <button type="button" onClick={openNewsletter} className={`${primaryCls} sm:flex-1`}><Mail className="h-4 w-4" /> Continue to Newsletter</button>
              )
            )}
          </div>
        </>
      )}
    </div>
    <OnSiteNow className={draft ? "hidden xl:mt-[7.25rem] xl:block" : "xl:mt-[7.25rem]"} />
    </div>
  );
}
