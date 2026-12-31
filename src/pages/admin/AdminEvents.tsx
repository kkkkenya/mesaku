import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { shrinkImage } from "@/lib/image";
import { uploadFile } from "@/lib/storage";
import { Loader2, Plus, Pencil, Trash2, Eye, EyeOff, X, CalendarDays, Archive, ArchiveRestore, Copy } from "lucide-react";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import LoadError from "@/components/admin/LoadError";
import EmptyState from "@/components/admin/EmptyState";
import ArchiveTabs from "@/components/admin/ArchiveTabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isArchivedEvent, isPastEvent } from "@/lib/archive";
import {
  isoToNairobiInput,
  nairobiInputToIso,
  formatEventDate,
  formatEventTime,
} from "@/lib/eventTime";

type Event = Tables<"events">;


const inputCls =
  "w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition-colors";

const labelCls = "block text-sm font-semibold text-slate-700 mb-1.5";

export default function AdminEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Event> | null>(null);
  const [saving, setSaving] = useState(false);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [view, setView] = useState<"active" | "archived">("active");


  const [loadFailed, setLoadFailed] = useState(false);
  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });
    setLoadFailed(Boolean(error));
    if (!error) setEvents(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const openNew = () => {
    setEditing({ title: "", description: "", venue: "", rsvp_url: "", status: "draft" });
    setPosterFile(null);
  };

  const save = async (status: "draft" | "published") => {
    if (!editing) return;
    if (!editing.title?.trim()) return void toast.error("The event needs a title.");
    if (status === "published" && !editing.event_date && !confirm("No date is set. Publish anyway?")) return;
    setSaving(true);

    let poster_url = editing.poster_url || null;
    if (posterFile) {
      try {
        poster_url = await uploadFile("media", await shrinkImage(posterFile), "events");
        if (!poster_url) throw new Error("The poster did not upload, so the event was not saved. Please try again.");
      } catch (err) {
        toast.error((err as Error).message);
        setSaving(false);
        return;
      }
    }

    const payload = {
      title: editing.title.trim(),
      description: editing.description || null,
      venue: editing.venue || null,
      rsvp_url: editing.rsvp_url || null,
      event_date: editing.event_date || null,
      poster_url,
      status,
      archived: editing.archived ?? false,

    };

    const result = editing.id
      ? await supabase.from("events").update(payload).eq("id", editing.id)
      : await supabase.from("events").insert(payload);

    if (result.error) {
      toast.error("Failed to save event: " + result.error.message);
      setSaving(false);
      return;
    }

    toast.success(status === "published" ? "The event is live" : "Saved as a draft");
    setSaving(false);
    setEditing(null);
    setPosterFile(null);
    fetchEvents();
  };

  const toggleStatus = async (ev: Event) => {
    const newStatus = ev.status === "published" ? "draft" : "published";
    const { error } = await supabase.from("events").update({ status: newStatus }).eq("id", ev.id);
    if (error) toast.error("Failed to update: " + error.message);
    else toast.success(newStatus === "published" ? "The event is live" : "Moved to drafts");
    fetchEvents();
  };

  const toggleArchive = async (ev: Event) => {
    // The date decides too, so an event that has passed only comes back with a new one.
    if (isPastEvent(ev.event_date)) {
      setEditing({ ...ev, archived: false });
      setPosterFile(null);
      toast.info("This event has passed. Give it a new date to bring it back.");
      return;
    }
    const next = !ev.archived;
    const { error } = await supabase.from("events").update({ archived: next }).eq("id", ev.id);
    if (error) {
      toast.error("Failed to update: " + error.message);
      return;
    }
    toast.success(next ? "Event archived" : "Event restored");
    fetchEvents();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this event?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) toast.error("Failed to delete: " + error.message);
    fetchEvents();
  };

  const archivedEvents = events.filter(isArchivedEvent);
  const activeEvents = events.filter((e) => !isArchivedEvent(e));
  const visible = view === "archived" ? archivedEvents : activeEvents;


  return (
    <div className="max-w-5xl">
      <AdminPageHeader
        title="Events"
        breadcrumb="Events"
        subtitle="Manage MESA events: set dates, descriptions, posters, and RSVP links."
        action={
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-opacity shadow-sm"
          >
            <Plus className="h-4 w-4" /> New Event
          </button>
        }
      />

      {/* Editor modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-heading text-xl font-bold text-slate-900">
                {editing.id ? "Edit" : "New"} Event
              </h2>
              <button
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className={labelCls}>Title</label>
              <input
                className={inputCls}
                placeholder="e.g. Annual Engineering Showcase"
                value={editing.title || ""}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>

            <div>
              <label className={labelCls}>Description</label>
              <textarea
                className={`${inputCls} h-auto py-3`}
                rows={4}
                placeholder="Tell members what to expect…"
                value={editing.description || ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Venue</label>
                <input
                  className={inputCls}
                  placeholder="e.g. KU Engineering Hall"
                  value={editing.venue || ""}
                  onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Date & Time</label>
                <input
                  className={inputCls}
                  type="datetime-local"
                  value={isoToNairobiInput(editing.event_date)}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      event_date: nairobiInputToIso(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>RSVP URL</label>
              <input
                className={inputCls}
                placeholder="https://forms.gle/…"
                value={editing.rsvp_url || ""}
                onChange={(e) => setEditing({ ...editing, rsvp_url: e.target.value })}
              />
            </div>

            <div>
              <label className={labelCls}>Poster Image</label>
              {editing.poster_url && !posterFile && (
                <img
                  src={editing.poster_url}
                  alt=""
                  className="h-32 object-cover rounded-md mb-2 border border-slate-200"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                className="text-sm file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-brand file:text-brand-foreground file:font-semibold file:cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.archived ?? false}
                onChange={(e) => setEditing({ ...editing, archived: e.target.checked })}
                className="h-4 w-4 accent-brand"
              />
              <span className="text-sm font-semibold text-slate-700">
                Archived
                <span className="block text-xs font-normal text-slate-500">
                  Hidden from upcoming events, shown in the public archive.
                </span>
              </span>
            </label>


            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setEditing(null)}
                className="h-11 px-6 rounded-lg border-2 border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => save("draft")}
                disabled={saving}
                className="h-11 px-5 rounded-lg border-2 border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-50"
              >
                {editing.id && editing.status === "published" ? "Move to drafts" : "Save draft"}
              </button>
              <button
                onClick={() => save("published")}
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center h-11 px-6 rounded-lg bg-brand text-brand-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editing.id && editing.status === "published" ? (
                  "Save changes"
                ) : (
                  "Publish"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {!loading && events.length > 0 && (
        <ArchiveTabs
          view={view}
          onChange={setView}
          activeCount={activeEvents.length}
          archivedCount={archivedEvents.length}
        />
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : loadFailed ? (
        <LoadError what="events" onRetry={fetchEvents} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={view === "archived" ? <Archive className="h-7 w-7" /> : <CalendarDays className="h-7 w-7" />}
          title={view === "archived" ? "Archive is empty" : "No events yet"}
          description={
            view === "archived"
              ? "Events move here on their own a day after they happen, and stay in the public archive."
              : "Create your first event to start engaging MESA members."
          }
          action={
            view === "archived" ? undefined : (
              <button
                onClick={openNew}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-brand text-brand-foreground font-semibold hover:opacity-90"
              >
                <Plus className="h-4 w-4" /> New Event
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((ev) => (
            <div
              key={ev.id}
              className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow ${
                isArchivedEvent(ev) ? "opacity-70" : ""
              }`}
            >
              <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                {ev.poster_url && (
                  <img
                    src={ev.poster_url}
                    alt=""
                    className={`h-14 w-14 sm:h-16 sm:w-16 object-cover rounded-lg shrink-0 ${
                      isArchivedEvent(ev) ? "grayscale" : ""
                    }`}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate text-slate-900">{ev.title}</p>
                  <p className="text-sm text-slate-500 truncate">
                    {ev.event_date
                      ? (() => {
                          const d = formatEventDate(ev.event_date);
                          return `${d.day} ${d.month} ${d.year}, ${formatEventTime(ev.event_date)}`;
                        })()
                      : "No date"}{" "}
                    · {ev.venue || "No venue"}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    isArchivedEvent(ev)
                      ? "bg-slate-200 text-slate-600"
                      : ev.status === "published"
                        ? "bg-brand text-brand-foreground"
                        : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {isArchivedEvent(ev) ? "archived" : ev.status}
                </span>
                <div className="flex gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => toggleArchive(ev)}
                        aria-label={isArchivedEvent(ev) ? "Restore from archive" : "Archive"}
                        className="h-10 w-10 inline-flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-600"
                      >
                        {isArchivedEvent(ev) ? (
                          <ArchiveRestore className="h-4 w-4" />
                        ) : (
                          <Archive className="h-4 w-4" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{isArchivedEvent(ev) ? "Restore" : "Archive"}</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => toggleStatus(ev)}
                        aria-label={ev.status === "published" ? "Unpublish" : "Publish"}
                        className="h-10 w-10 inline-flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-600"
                      >
                        {ev.status === "published" ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {ev.status === "published" ? "Unpublish" : "Publish"}
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => {
                          setEditing(ev);
                          setPosterFile(null);
                        }}
                        aria-label="Edit"
                        className="h-10 w-10 inline-flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Edit</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => {
                          setEditing({ ...ev, id: undefined, event_date: null, status: "draft", archived: false });
                          setPosterFile(null);
                        }}
                        aria-label="Copy as a new event"
                        className="h-10 w-10 inline-flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-600"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Copy as a new event</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => remove(ev.id)}
                        aria-label="Delete"
                        className="h-10 w-10 inline-flex items-center justify-center rounded-md hover:bg-red-50 text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
