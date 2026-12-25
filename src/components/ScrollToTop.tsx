import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    const id = hash ? decodeURIComponent(hash.slice(1)) : "";

    if (!id) {
      window.scrollTo(0, 0);
      return;
    }

    const scrollToTarget = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return true;
      }
      return false;
    };

    if (scrollToTarget()) return;

    let frameId: number | null = null;
    let observer: MutationObserver | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    frameId = requestAnimationFrame(() => {
      frameId = null;
      if (scrollToTarget()) {
        cleanup();
        return;
      }

      observer = new MutationObserver(() => {
        if (scrollToTarget()) {
          cleanup();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });

      timeoutId = setTimeout(cleanup, 2000);
    });

    return cleanup;
  }, [pathname, hash, key]);

  return null;
};

export default ScrollToTop;
