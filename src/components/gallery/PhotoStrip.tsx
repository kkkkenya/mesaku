import { useEffect, useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";
import type { Photo } from "@/lib/gallery";
import PhotoImage from "./PhotoImage";

/**
 * A row of photos that drifts sideways, speeds up as the page scrolls and can be dragged.
 * Hidden from screen readers and the Tab key: the same photos are in the grid below it.
 */
const PhotoStrip = ({
  photos,
  reverse = false,
  paused,
  onOpen,
}: {
  photos: Photo[];
  reverse?: boolean;
  paused: boolean;
  onOpen: (photo: Photo) => void;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drift = useRef<gsap.core.Tween>();
  const held = useRef<{ x: number; progress: number } | null>(null);
  const dragged = useRef(false);
  const stopped = useRef(paused);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const tween = gsap.fromTo(
          track.current,
          { xPercent: reverse ? -50 : 0 },
          { xPercent: reverse ? 0 : -50, duration: photos.length * 6, ease: "none", repeat: -1 },
        );
        if (stopped.current) tween.pause();
        drift.current = tween;
        const settle = gsap.quickTo(tween, "timeScale", { duration: 0.6, ease: "power2.out" });
        ScrollTrigger.create({
          trigger: box.current,
          onUpdate: (self) => {
            if (held.current) return;
            settle(1 + Math.min(6, Math.abs(self.getVelocity()) / 250));
            gsap.delayedCall(0.2, () => !held.current && settle(1));
          },
          onToggle: (self) => (self.isActive && !stopped.current ? tween.play() : tween.pause()),
        });
        return () => {
          drift.current = undefined;
        };
      });
    },
    { dependencies: [photos], scope: box, revertOnUpdate: true },
  );

  useEffect(() => {
    stopped.current = paused;
    if (paused) drift.current?.pause();
    else drift.current?.play();
  }, [paused]);

  const release = () => {
    held.current = null;
    if (!stopped.current) drift.current?.play();
  };

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      onPointerDown={(e) => {
        dragged.current = false;
        if (!drift.current) return;
        drift.current.pause();
        held.current = { x: e.clientX, progress: drift.current.progress() };
      }}
      onPointerMove={(e) => {
        if (!held.current || !drift.current || !track.current) return;
        const moved = (e.clientX - held.current.x) / (track.current.offsetWidth / 2);
        if (Math.abs(e.clientX - held.current.x) > 5) dragged.current = true;
        drift.current.progress(gsap.utils.wrap(0, 1, held.current.progress + (reverse ? moved : -moved)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={() => held.current && release()}
    >
      <div ref={track} className="flex w-max">
        {[...photos, ...photos].map((photo, i) => (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            onClick={() => !dragged.current && onOpen(photo)}
            className="group mr-3 h-32 w-48 shrink-0 overflow-hidden rounded-lg bg-[#1E3A8A]/10 md:h-44 md:w-64"
          >
            <PhotoImage photo={photo} width={480} alt="" eager={i < 8} className="h-full w-full object-cover group-hover:scale-105" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default PhotoStrip;
