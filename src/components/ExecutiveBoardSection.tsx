import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { bundledPhotos, photoFraming } from "@/data/executivePhotos";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

type Executive = Tables<"executives">;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Width of a closed strip on phones, with its gap. */
const STRIP = 62;
const PANEL = "relative h-[460px] shrink-0 overflow-hidden rounded-xl md:h-full md:w-auto md:shrink md:min-w-0 md:basis-0";
const EASE = "duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/** One person: a slim strip centred on their face, or the full portrait while open. */
function Panel({ exec, open, onOpen }: { exec: Executive; open: boolean; onOpen: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = exec.image_url ?? bundledPhotos[exec.id];
  const { zoom = 1, origin = "50% 0%", faceX = 0.5 } = photoFraming[src?.split("/").pop() ?? ""] ?? {};
  const shift = {
    "--x": open ? "0px" : `${(0.5 - faceX) * 420}px`,
    "--phone-x": `${(0.5 - faceX) * 333}px`,
  } as React.CSSProperties;

  return (
    <button
      type="button"
      data-panel
      aria-current={open || undefined}
      aria-label={`${exec.name}, ${exec.role}`}
      onClick={onOpen}
      onFocus={onOpen}
      // Only a real movement counts: panels also slide under a mouse that is resting.
      onPointerMove={(e) => !open && e.pointerType === "mouse" && (e.movementX || e.movementY) && onOpen()}
      className={`${PANEL} block bg-[#0F172A] text-left text-white transition-[width,flex-grow] ${EASE} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#D4A017] ${
        open ? "w-[250px] md:grow-[5.2]" : "w-14 md:grow"
      }`}
    >
      <span
        style={shift}
        className={`absolute left-1/2 top-0 block h-full w-[333px] transition-transform [transform:translate(calc(-50%+var(--phone-x)),0)] md:w-[420px] md:[transform:translate(calc(-50%+var(--x)),0)] ${EASE}`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover object-top transition-[opacity,filter] duration-700 ${loaded ? "opacity-100" : "opacity-0"} ${open ? "" : "[filter:grayscale(1)_brightness(0.85)_sepia(1)_hue-rotate(188deg)_saturate(3.2)]"}`}
            style={{ transform: `scale(${zoom})`, transformOrigin: origin }}
          />
        ) : (
          <span className="flex h-full items-center justify-center bg-[#1E3A8A] font-heading text-5xl font-bold text-[#D4A017]">
            {getInitials(exec.name)}
          </span>
        )}
      </span>

      {/* A dark foot under the name */}
      <span className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 from-10% via-[#0F172A]/45 via-30% to-transparent to-60%" />

      <span
        aria-hidden="true"
        className={`absolute bottom-5 left-1/2 -translate-x-1/2 rotate-180 transition-opacity duration-300 [writing-mode:vertical-rl] ${
          open ? "opacity-0" : "opacity-100 delay-200"
        }`}
      >
        <span className="whitespace-nowrap font-heading text-lg font-bold leading-tight">{exec.name}</span>
      </span>

      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 block w-[250px] px-5 pb-6 transition-[opacity,transform] motion-reduce:transition-none md:w-[360px] md:px-7 md:pb-7 ${
          open ? "translate-y-0 opacity-100 delay-200 duration-500" : "translate-y-4 opacity-0 duration-150"
        }`}
      >
        <span className="block h-1 w-14 bg-[#D4A017]" />
        <span className="mt-4 block font-heading text-2xl font-bold leading-tight md:text-4xl">{exec.name}</span>
        <span className="mt-1.5 block text-base text-white/85 md:text-lg">{exec.role}</span>
      </span>
    </button>
  );
}

export default function ExecutiveBoardSection() {
  const [executives, setExecutives] = useState<Executive[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);

  const openPanel = (id: string, index: number) => {
    setOpenId(id);
    // On phones the row scrolls: bring the opening panel in, with the strip before it still showing.
    // It moves on the same curve as the panel's width, so the two read as one motion.
    const el = row.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const left = gsap.utils.clamp(0, el.scrollWidth - el.clientWidth, (index - 1) * STRIP);
    if (window.matchMedia(MOTION_OK).matches) gsap.to(el, { scrollLeft: left, duration: 0.7, ease: "expo.out", overwrite: true });
    else el.scrollLeft = left;
  };

  useGSAP(
    () => {
      if (!executives?.length) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from("[data-panels]", {
          y: 48,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: "[data-panels]", start: "top 85%", once: true },
        });
      });
    },
    { scope: ref, dependencies: [executives], revertOnUpdate: true },
  );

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

  // No one listed (not an error): leave the section out.
  if (executives !== null && !failed && executives.length === 0) return null;

  const open = openId ?? executives?.[0]?.id;

  return (
    <section ref={ref} id="executive-board" className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <h2 className="font-heading text-3xl font-bold text-navy md:text-5xl">Executive Board</h2>
        <p className="mt-3 text-gray-600 md:text-lg">The students who run MESA KU.</p>

        {failed ? (
          <p className="py-12 text-gray-600">The executive board could not be loaded. Please refresh the page.</p>
        ) : (
          <div
            ref={row}
            onTouchStart={() => gsap.killTweensOf(row.current)}
            data-panels
            className="-mx-4 mt-8 flex gap-1.5 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] md:mx-0 md:mt-10 md:h-[580px] md:gap-2 md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
          >
            {executives
              ? executives.map((exec, i) => (
                  <Panel key={exec.id} exec={exec} open={exec.id === open} onOpen={() => openPanel(exec.id, i)} />
                ))
              : Array.from({ length: 10 }, (_, i) => (
                  <div key={i} className={`${PANEL} animate-pulse bg-gray-100 ${i === 0 ? "w-[250px] md:grow-[5.2]" : "w-14 md:grow"}`} />
                ))}
          </div>
        )}
      </div>
    </section>
  );
}
