import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { isArchivedAnnouncement, isArchivedEvent } from "@/lib/archive";
import { formatEventDate, formatEventTime } from "@/lib/eventTime";

type Item = { id: string; title: string; when: string };
type State = { events: Item[]; news: Item[]; drafts: { to: string; label: string }[] };

const plural = (n: number, word: string) => `${n} ${word} draft${n === 1 ? "" : "s"}`;

/** What visitors can see right now, and anything saved but not published. */
export default function OnSiteNow({ className = "" }: { className?: string }) {
  const [state, setState] = useState<State | "failed" | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      supabase.from("events").select("id,title,event_date,status,archived").order("event_date", { ascending: true }),
      supabase.from("announcements").select("id,title,date,published,archived").order("date", { ascending: false }),
    ]).then(([events, news]) => {
      if (!mounted) return;
      if (events.error || news.error) return setState("failed");
      const current = events.data.filter((e) => !isArchivedEvent(e));
      const recent = news.data.filter((a) => !isArchivedAnnouncement(a));
      const eventDrafts = current.filter((e) => e.status !== "published").length;
      const newsDrafts = recent.filter((a) => !a.published).length;
      setState({
        events: current
          .filter((e) => e.status === "published")
          .slice(0, 3)
          .map((e) => {
            const d = e.event_date && formatEventDate(e.event_date);
            return { id: e.id, title: e.title, when: d ? `${d.day} ${d.month}, ${formatEventTime(e.event_date!)}` : "No date yet" };
          }),
        news: recent
          .filter((a) => a.published)
          .slice(0, 2)
          .map((a) => ({ id: a.id, title: a.title, when: new Date(a.date).toLocaleDateString("en-KE", { day: "numeric", month: "short" }) })),
        drafts: [
          ...(eventDrafts ? [{ to: "/admin/events", label: plural(eventDrafts, "event") }] : []),
          ...(newsDrafts ? [{ to: "/admin/announcements", label: plural(newsDrafts, "announcement") }] : []),
        ],
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const list = (title: string, items: Item[], empty: string, to: string) => (
    <div>
      <h3 className="flex items-baseline justify-between text-sm font-semibold text-slate-700">
        {title}
        <Link to={to} aria-label={`Manage ${title.toLowerCase()}`} className="py-1 text-brand hover:underline">Manage</Link>
      </h3>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="py-2">
              <p className="text-sm font-medium leading-snug text-slate-900">{item.title}</p>
              <p className="text-xs text-slate-500">{item.when}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <aside className={`space-y-5 self-start rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="font-heading text-lg font-bold text-slate-900">On the site now</h2>
      {state === null && <p className="text-sm text-slate-500">Loading</p>}
      {state === "failed" && <p className="text-sm text-red-700">This could not be loaded. You can still post.</p>}
      {state && state !== "failed" && (
        <>
          {list("Upcoming events", state.events, "None. The homepage says there are no upcoming events.", "/admin/events")}
          {list("Announcements", state.news, "Nothing from the last 90 days.", "/admin/announcements")}
          {state.drafts.length > 0 && (
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">Saved, not published</p>
              {state.drafts.map((d) => (
                <Link key={d.to} to={d.to} className="block py-1 underline">{d.label}</Link>
              ))}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
