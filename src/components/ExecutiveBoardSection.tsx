import { useReveal } from "@/lib/motion";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { bundledPhotos } from "@/data/executivePhotos";

type Executive = Tables<"executives">;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function MemberCard({
  name,
  role,
  image,
}: {
  name: string;
  role: string;
  image?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(image) && !imgError;

  return (
    <div
      data-reveal
      className="relative w-full overflow-hidden rounded-sm bg-gray-100"
      style={{ aspectRatio: "3 / 4" }}
    >
      {showImage ? (
        <img
          src={image}
          alt={`${name} - ${role}, MESA KU`}
          width={400}
          height={533}
          // Board sits at the bottom of the page: lazy-load so the photos
          // never compete with the hero, and keep full quality since the
          // wait is acceptable here.
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300"
          style={{ opacity: loaded ? 1 : 0 }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1E3A8A] to-[#0F172A]"
        >
          <span className="font-heading text-3xl md:text-4xl font-bold tracking-wider text-[#D4A017] select-none -mt-8">
            {getInitials(name)}
          </span>
        </div>
      )}

      {/* Always-visible bottom gradient so text stays legible on both desktop and mobile */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
        style={{
          background:
            "linear-gradient(to top, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.45) 55%, rgba(15,23,42,0) 100%)",
        }}
      />

      {/* Always-visible name and role on desktop as well as mobile */}
      <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
        <p className="text-white font-bold text-sm md:text-base leading-tight">
          {name}
        </p>
        <p className="text-white/80 text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.15em] mt-1">
          {role}
        </p>
      </div>
    </div>
  );
}

function photoFor(exec: Executive): string | undefined {
  return exec.image_url ?? bundledPhotos[exec.id] ?? undefined;
}

export default function ExecutiveBoardSection() {
  const [executives, setExecutives] = useState<Executive[] | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useReveal([executives]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("executives")
        .select("*")
        .eq("archived", false)
        .order("order_index", { ascending: true });
      if (cancelled) return;
      if (error) {
        console.error("Failed to load executive board:", error);
        setFailed(true);
        setExecutives([]);
        return;
      }
      setExecutives(data ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Board removed entirely (not an error) — don't render an empty section.
  if (executives !== null && !failed && executives.length === 0) return null;

  return (
    <section ref={ref} id="executive-board" className="py-16 bg-white">
      <style>{`.carousel-hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>

      <div className="max-w-6xl mx-auto px-4 md:px-8">
        {/* Section heading */}
        <div data-reveal className="mb-10">
          <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase mb-2">
            Leadership
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
            Executive Board
          </h2>
        </div>

        {failed ? (
          <p className="text-center text-muted-foreground py-12">
            Executive board details are unavailable right now. Please check back soon.
          </p>
        ) : (
          <>
            {/* Desktop grid: 5 columns */}
            <div className="hidden md:grid grid-cols-5 gap-4">
              {(executives ?? Array.from({ length: 10 })).map((exec, idx) =>
                exec ? (
                  <MemberCard
                    key={exec.id}
                    name={exec.name}
                    role={exec.role}
                    image={photoFor(exec)}
                  />
                ) : (
                  <div
                    key={`skeleton-${idx}`}
                    className="w-full bg-gray-100 rounded-sm animate-pulse"
                    style={{ aspectRatio: "3 / 4" }}
                  />
                )
              )}
            </div>

            {/* Mobile horizontal carousel */}
            <div
              className="carousel-hide-scrollbar flex md:hidden overflow-x-auto gap-3 pb-4 snap-x snap-mandatory scroll-smooth -mx-4 px-4"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {(executives ?? Array.from({ length: 5 })).map((exec, idx) =>
                exec ? (
                  <div key={exec.id} className="flex-shrink-0 w-[200px] snap-start">
                    <MemberCard name={exec.name} role={exec.role} image={photoFor(exec)} />
                  </div>
                ) : (
                  <div
                    key={`skeleton-${idx}`}
                    className="flex-shrink-0 w-[200px] bg-gray-100 rounded-sm animate-pulse"
                    style={{ aspectRatio: "3 / 4" }}
                  />
                )
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
