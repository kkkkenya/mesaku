import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip);

/** Motion runs only for visitors who have not asked for less of it. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

const FROM: Record<string, gsap.TweenVars> = {
  up: { y: 32 },
  left: { x: -36 },
  right: { x: 36 },
  zoom: { scale: 0.92, y: 20 },
};

/**
 * Fades in every [data-reveal] element inside the returned ref as it scrolls into view.
 * Values: up (default), left, right, zoom. Pass the data a section loads as `deps`
 * so elements that arrive later are picked up too; ones already shown stay shown.
 */
export function useReveal<T extends HTMLElement = HTMLElement>(deps: unknown[] = []) {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        const items = gsap.utils
          .toArray<HTMLElement>("[data-reveal]", root)
          .filter((el) => !el.dataset.revealed);
        if (!items.length) return;
        items.forEach((el) => gsap.set(el, { opacity: 0, ...(FROM[el.dataset.reveal ?? ""] ?? FROM.up) }));
        ScrollTrigger.batch(items, {
          start: "top 88%",
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) => ((el as HTMLElement).dataset.revealed = "true"));
            gsap.to(batch, {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.8,
              ease: "power3.out",
              stagger: 0.09,
              clearProps: "opacity,transform",
            });
          },
        });
      });
    },
    { dependencies: deps, revertOnUpdate: true },
  );

  return ref;
}

export { Flip, gsap, ScrollTrigger, useGSAP };
