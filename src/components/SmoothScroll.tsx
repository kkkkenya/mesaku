import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/motion";

/** Smooth wheel scrolling, and fresh scroll positions whenever loaded content changes the page height. */
const SmoothScroll = () => {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(true), 200);
    });
    observer.observe(document.body);

    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      // The popup, menu and dialogs lock the body while open; leave the wheel to the browser then.
      const lenis = new Lenis({
        lerp: 0.085,
        prevent: () => document.body.style.overflow === "hidden" || document.body.hasAttribute("data-scroll-locked"),
      });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      // A click or key press catches a gliding page, so the link it opens is not scrolled past.
      const settle = () => lenis.scrollTo(lenis.scroll, { immediate: true });
      window.addEventListener("pointerdown", settle);
      window.addEventListener("keydown", settle);
      return () => {
        window.removeEventListener("pointerdown", settle);
        window.removeEventListener("keydown", settle);
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      mm.revert();
    };
  }, []);

  return null;
};

export default SmoothScroll;
