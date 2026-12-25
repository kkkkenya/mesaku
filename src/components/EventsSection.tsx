import { MapPin, Clock, CalendarCheck, CalendarPlus, Loader2, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useReveal } from "@/lib/motion";
import type { Tables } from "@/integrations/supabase/types";
import { isArchivedEvent } from "@/lib/archive";
import { formatEventDate, formatEventTime } from "@/lib/eventTime";
import CalendarOptionsSheet from "./CalendarOptionsSheet";

type EventData = Tables<"events">;

const EventsSection = () => {
  const [calEvent, setCalEvent] = useState<EventData | null>(null);
  const [events, setEvents] = useState<EventData[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useReveal([loading]);

  useEffect(() => {
    supabase
      .from("events")
      .select("*")
      .eq("status", "published")
      .order("event_date", { ascending: true })
      .then(({ data }) => {
        const upcoming = (data || []).filter((e) => !isArchivedEvent(e)).slice(0, 3);
        setEvents(upcoming);
        setLoading(false);
      });
  }, []);

  // Calendar handled by CalendarOptionsSheet via setCalEvent

  return (
    <section id="events" className="py-12 md:py-20 bg-gray-50" ref={ref}>
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <h2 data-reveal className="font-heading text-2xl md:text-3xl lg:text-4xl font-bold text-navy mb-12">
          {events.length === 0
            ? "Events"
            : "Workshops, industrial visits, design competitions and community activities coming up at MESA KU."}
        </h2>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : events.length === 0 ? (
          <div data-reveal className="text-center py-16 space-y-5">
            <p className="text-muted-foreground">No upcoming events right now. Check back soon!</p>
            <div>
              <Link
                to="/events"
                className="border border-[#1E3A8A] text-[#1E3A8A] px-6 h-12 inline-flex items-center rounded-lg hover:bg-[#1E3A8A] hover:text-white transition-colors font-semibold"
              >
                See past events
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            {events.map((event) => {
              const dateInfo = event.event_date ? formatEventDate(event.event_date) : null;
              return (
                <div
                  key={event.id}
                  data-reveal
                  className="bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300 flex flex-col"
                >
                  {event.poster_url && (
                    <img src={event.poster_url} alt={`${event.title} - MESA KU event at Kenyatta University`} className="w-full h-48 object-cover" loading="lazy" />
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    {/* Title */}
                    <h3 className="font-heading text-lg font-bold text-navy mb-1.5">{event.title}</h3>

                    {/* Description */}
                    <p className="text-muted-foreground text-sm leading-relaxed mb-4 line-clamp-3">{event.description}</p>

                    {/* Event meta */}
                    {dateInfo && (
                      <div className="flex items-center gap-3 rounded-lg bg-muted/50 px-3.5 py-2.5 mb-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5 font-semibold text-foreground">
                          <CalendarCheck className="w-4 h-4 text-primary shrink-0" />
                          <span>{dateInfo.day} {dateInfo.month} {dateInfo.year}</span>
                        </div>
                        <span className="text-border">|</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {formatEventTime(event.event_date!)}
                        </span>
                        {event.venue && (
                          <>
                            <span className="text-border">|</span>
                            <span className="flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{event.venue}</span>
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    {/* Actions — pushed to bottom */}
                    <div className="mt-auto flex flex-col gap-2">
                      {event.rsvp_url && (
                        <a
                          href={event.rsvp_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 bg-[#1E3A8A] text-white h-11 rounded-lg text-sm font-semibold hover:bg-[#15498f] transition-colors w-full"
                        >
                          <CalendarCheck size={16} /> RSVP Now
                          <ExternalLink size={13} className="opacity-80" aria-label="Opens in new tab" />
                        </a>
                      )}
                      {event.event_date && (
                        <button
                          onClick={() => setCalEvent(event)}
                          className="flex items-center justify-center gap-2 text-[#1E3A8A] h-11 rounded-lg text-sm font-medium hover:bg-muted/60 transition-colors w-full"
                        >
                          <CalendarPlus size={15} /> Add to Calendar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="flex justify-center mt-10">
            <Link
              to="/events"
              className="border border-[#1E3A8A] text-[#1E3A8A] px-6 h-12 inline-flex items-center rounded-lg hover:bg-[#1E3A8A] hover:text-white transition-colors font-semibold"
            >
              See All Events
            </Link>
          </div>
        )}
      </div>

      <CalendarOptionsSheet event={calEvent} onClose={() => setCalEvent(null)} />
    </section>
  );
};

export default EventsSection;
