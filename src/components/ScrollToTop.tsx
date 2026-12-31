import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** How long content may keep loading above a linked section and still move it. */
const SETTLE_MS = 5000;
const TAKEOVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** New pages open at the top; links to a section scroll to it and hold it there while the page loads. */
const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    const id = hash ? decodeURIComponent(hash.slice(1)) : "";
    if (!id) {
      window.scrollTo(0, 0);
      return;
    }

    const align = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

    // Fires once at the start, then whenever something loads and changes the page height.
    const resize = new ResizeObserver(align);
    resize.observe(document.body);
    const stop = () => {
      resize.disconnect();
      clearTimeout(timer);
      TAKEOVER.forEach((type) => window.removeEventListener(type, stop));
    };
    const timer = setTimeout(stop, SETTLE_MS);
    TAKEOVER.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    return stop;
  }, [pathname, hash, key]);

  return null;
};

export default ScrollToTop;
