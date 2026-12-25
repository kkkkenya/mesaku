import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, X } from "lucide-react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { formatAlbumDate, type Photo } from "@/lib/gallery";
import PhotoImage from "./PhotoImage";

const SWIPE = 60;
const SLIDE_SECONDS = 4;
const button =
  "flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4A017]";

/** Full-screen photo viewer: arrow keys, swipe or drag, and a strip of thumbnails. */
const Lightbox = ({
  photos,
  index,
  onChange,
}: {
  photos: Photo[];
  index: number | null;
  onChange: (index: number | null) => void;
}) => {
  const photo = index === null ? undefined : photos[index];
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const direction = useRef(0);
  const drag = useRef<number | null>(null);
  // A swipe ends in a click event too; that one must not close the viewer.
  const swiped = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [readyId, setReadyId] = useState<string | null>(null);
  const [bar, setBar] = useState<HTMLSpanElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const go = (step: number) => {
    if (index === null) return;
    direction.current = step;
    onChange((index + step + photos.length) % photos.length);
  };

  const close = () => {
    setPlaying(false);
    onChange(null);
  };

  // Fetch the neighbours early so the next photo is ready.
  useEffect(() => {
    if (index === null) return;
    [1, -1].forEach((step) => {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = photos[(index + step + photos.length) % photos.length].src(1600);
    });
    const thumb = strip.current?.querySelector<HTMLElement>("[aria-current]");
    if (thumb && strip.current) {
      strip.current.scrollTo({ left: thumb.offsetLeft - strip.current.clientWidth / 2 + thumb.clientWidth / 2, behavior: "smooth" });
    }
  }, [index, photos, stage]);

  useGSAP(
    () => {
      if (!stage) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          stage,
          direction.current ? { x: direction.current * 70, opacity: 0 } : { scale: 0.94, opacity: 0 },
          { x: 0, scale: 1, opacity: 1, duration: 0.4, ease: "power3.out" },
        );
      });
    },
    { dependencies: [photo?.id, stage] },
  );

  // The bar filling up is the slideshow's clock. It starts once the photo has loaded.
  useGSAP(
    () => {
      if (!playing || !bar || !photo || readyId !== photo.id) return;
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: SLIDE_SECONDS, ease: "none", onComplete: () => go(1) });
    },
    { dependencies: [playing, bar, photo?.id, readyId], revertOnUpdate: true },
  );

  // A strip of hundreds would be slow; show the ones around the current photo.
  const from = Math.max(0, (index ?? 0) - 12);
  const nearby = photos.slice(from, (index ?? 0) + 13);

  return (
    <Dialog.Root
      open={Boolean(photo)}
      onOpenChange={(open) => {
        if (open) return;
        direction.current = 0;
        close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-[#0b1220]/95 data-[state=open]:animate-in data-[state=open]:fade-in" />
        {photo && index !== null && (
          <Dialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={() => {
              opener.current = document.activeElement as HTMLElement | null;
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              opener.current?.focus({ preventScroll: true });
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") go(-1);
              if (e.key === "ArrowRight") go(1);
            }}
            className="fixed inset-0 z-[60] flex flex-col text-white outline-none"
          >
            <div className="flex items-center gap-3 px-4 py-3 md:px-6">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="truncate font-heading text-base font-bold md:text-lg">{photo.album}</Dialog.Title>
                <p className="text-sm text-white/70" aria-live="polite">
                  {[formatAlbumDate(photo.date), `${index + 1} of ${photos.length}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                className={button}
              >
                {playing ? <Pause size={20} /> : <Play size={20} />}
              </button>
              {photo.link && (
                <a href={photo.link} target="_blank" rel="noopener noreferrer" aria-label="Open this photo in Google Drive" className={button}>
                  <ExternalLink size={20} />
                </a>
              )}
              <Dialog.Close aria-label="Close" className={button}>
                <X size={24} />
              </Dialog.Close>
            </div>

            <div
              className="relative flex min-h-0 flex-1 touch-pan-y select-none items-center justify-center px-2 md:px-20"
              onClick={(e) => {
                if (e.target === e.currentTarget && !swiped.current) close();
              }}
              onPointerDown={(e) => {
                drag.current = e.clientX;
                swiped.current = false;
              }}
              onPointerMove={(e) => {
                if (drag.current !== null && stage) gsap.set(stage, { x: e.clientX - drag.current });
              }}
              onPointerUp={(e) => {
                const moved = drag.current === null ? 0 : e.clientX - drag.current;
                drag.current = null;
                swiped.current = Math.abs(moved) > 5;
                if (Math.abs(moved) > SWIPE) go(moved < 0 ? 1 : -1);
                else if (stage) gsap.to(stage, { x: 0, duration: 0.25 });
              }}
              onPointerCancel={() => {
                drag.current = null;
                if (stage) gsap.to(stage, { x: 0, duration: 0.25 });
              }}
            >
              <div ref={setStage} className="pointer-events-none flex h-full w-full items-center justify-center">
                <PhotoImage photo={photo} width={1600} eager onReady={() => setReadyId(photo.id)} alt={`${photo.album}, photo ${index + 1}`} className="pointer-events-auto max-h-full max-w-full rounded object-contain" />
              </div>
              <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${button} absolute left-4 hidden md:flex`}>
                <ChevronLeft size={28} />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${button} absolute right-4 hidden md:flex`}>
                <ChevronRight size={28} />
              </button>
            </div>

            <span className="block h-0.5 w-full" aria-hidden="true">
              {playing && <span ref={setBar} className="block h-full origin-left scale-x-0 bg-[#D4A017]" />}
            </span>
            <div ref={strip} className="relative flex gap-2 overflow-x-auto px-4 py-4 [scrollbar-width:none]">
              {nearby.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Photo ${from + i + 1}`}
                  aria-current={from + i === index || undefined}
                  onClick={() => {
                    direction.current = Math.sign(from + i - index);
                    onChange(from + i);
                  }}
                  className="h-14 w-14 shrink-0 overflow-hidden rounded opacity-50 outline-offset-2 transition-opacity first:ml-auto last:mr-auto hover:opacity-100 aria-[current]:opacity-100 aria-[current]:outline aria-[current]:outline-2 aria-[current]:outline-[#D4A017]"
                >
                  <PhotoImage photo={p} width={160} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </Dialog.Content>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default Lightbox;
