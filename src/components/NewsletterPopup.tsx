import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, CheckCircle, Loader2, X } from "lucide-react";
import PhotoImage from "@/components/gallery/PhotoImage";
import { formatAlbumDate, useGallery } from "@/lib/gallery";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { popupDismissed, rememberDismissed, useSubscribe } from "@/lib/subscribe";

const WAIT_MS = 10000;
const SWIPE_CLOSE = 110;
const motionOk = () => window.matchMedia(MOTION_OK).matches;

/** True while a photo, the phone menu or anything else already covers the page. */
const pageIsCovered = () =>
  document.body.hasAttribute("data-scroll-locked") || getComputedStyle(document.body).overflow === "hidden";

const newsletterInView = () => {
  const box = document.getElementById("newsletter")?.getBoundingClientRect();
  return Boolean(box && box.top < window.innerHeight && box.bottom > 0);
};

const NewsletterPopup = () => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isPublic = !/^\/(admin|login)/.test(pathname);

  // Opens once the visitor has stayed a while and read part of the page.
  useEffect(() => {
    if (!isPublic || popupDismissed()) return;
    let waited = false;
    let shown = false;

    const tryShow = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const read = room <= 0 ? 1 : window.scrollY / room;
      if (shown || !waited || read < 0.4 || popupDismissed() || pageIsCovered() || newsletterInView()) return;
      shown = true;
      setOpen(true);
    };
    const timer = setTimeout(() => {
      waited = true;
      tryShow();
    }, WAIT_MS);
    window.addEventListener("scroll", tryShow, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", tryShow);
    };
  }, [isPublic]);

  return open && isPublic ? <PopupCard onClosed={() => setOpen(false)} /> : null;
};

const PopupCard = ({ onClosed }: { onClosed: () => void }) => {
  const { email, setEmail, loading, result, submit, trap } = useSubscribe();
  const { albums, offline } = useGallery();
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const dragFrom = useRef<number | null>(null);
  const closing = useRef(false);

  const latest = albums[0];
  const photo = latest?.photos[Math.floor(latest.photos.length / 2)];
  const isSheet = () => window.innerWidth < 640;

  useGSAP(
    () => {
      if (!card || !motionOk()) return;
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(card.parentElement, { opacity: 0, duration: 0.3, ease: "none" }, 0)
        .from(card, isSheet() ? { yPercent: 100, duration: 0.5 } : { y: 40, scale: 0.96, opacity: 0, duration: 0.5 }, 0)
        .from("[data-pop-photo]", { scale: 1.15, duration: 1.2 }, 0.05)
        .from("[data-pop-item]", { y: 16, opacity: 0, duration: 0.45, stagger: 0.06 }, 0.2);
    },
    { dependencies: [card], scope: { current: card } },
  );

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (!result?.ok) rememberDismissed();
    if (!card || !motionOk()) return onClosed();
    gsap.to(card.parentElement, { opacity: 0, duration: 0.25, ease: "none" });
    gsap.to(card, { y: isSheet() ? card.offsetHeight : 24, duration: 0.25, ease: "power2.in", onComplete: onClosed });
  };

  useEffect(() => {
    if (result?.ok) done.current?.focus();
  }, [result]);

  return (
    <Dialog.Root open onOpenChange={(next) => !next && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0F172A]/75 sm:items-center sm:p-4">
          <Dialog.Content
            ref={setCard}
            onOpenAutoFocus={(e) => {
              opener.current = document.activeElement as HTMLElement | null;
              e.preventDefault();
              // On a phone, focusing the field would throw the keyboard over the sheet.
              if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
              else (e.currentTarget as HTMLElement).focus();
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              opener.current?.focus({ preventScroll: true });
            }}
            className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white text-[#12203A] shadow-2xl outline-none sm:max-w-[460px] sm:rounded-2xl"
          >
            {/* The photo doubles as the handle: drag it down to close the sheet on a phone */}
            <div
              className="relative aspect-[2/1] touch-none overflow-hidden bg-[#1E3A8A] sm:aspect-[16/9]"
              onTouchStart={(e) => {
                dragFrom.current = e.touches[0].clientY;
              }}
              onTouchMove={(e) => {
                if (dragFrom.current !== null) gsap.set(card, { y: Math.max(0, e.touches[0].clientY - dragFrom.current) });
              }}
              onTouchEnd={(e) => {
                const moved = dragFrom.current === null ? 0 : e.changedTouches[0].clientY - dragFrom.current;
                dragFrom.current = null;
                if (moved > SWIPE_CLOSE) close();
                else gsap.to(card, { y: 0, duration: 0.25 });
              }}
            >
              {photo && (
                <div data-pop-photo className="h-full w-full">
                  <PhotoImage photo={photo} width={900} eager alt="" className="h-full w-full object-cover" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-transparent to-[#0F172A]/30" />
              <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/70 sm:hidden" />
              {latest && !offline && (
                <p className="absolute inset-x-0 bottom-0 px-6 pb-4 text-sm font-medium leading-snug text-white sm:px-8">
                  {[latest.title, formatAlbumDate(latest.date)].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>

            <div className="border-t-4 border-[#D4A017] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pb-8">
              {result?.ok ? (
                <div role="status">
                  <CheckCircle className="text-green-700" size={32} />
                  <Dialog.Title className="mt-3 font-heading text-[28px] font-bold leading-tight">
                    {result.pending ? "One more step" : "You're on the list"}
                  </Dialog.Title>
                  <Dialog.Description className="mt-2 break-words text-base leading-relaxed text-[#44536B]">
                    {result.pending
                      ? `We sent a confirmation email to ${email}. Open it to rejoin the list.`
                      : `Look out for the next issue at ${email}.`}
                  </Dialog.Description>
                  <button
                    ref={done}
                    type="button"
                    onClick={close}
                    className="mt-6 h-12 w-full rounded-lg bg-[#1E3A8A] text-base font-bold text-white transition-colors hover:bg-[#15498f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <Dialog.Title data-pop-item className="font-heading text-[28px] font-bold leading-tight sm:text-3xl">
                    Be at the next one
                  </Dialog.Title>
                  <Dialog.Description data-pop-item className="mt-2 text-base leading-relaxed text-[#44536B]">
                    Get MESA events, workshops and competitions by email, about twice a month.
                  </Dialog.Description>

                  <form data-pop-item noValidate onSubmit={submit} className="relative mt-5">
                    <label htmlFor="popup-email" className="mb-1.5 block text-sm font-semibold">
                      Email address
                    </label>
                    <input
                      ref={input}
                      id="popup-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="off"
                      spellCheck={false}
                      placeholder="you@students.ku.ac.ke"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      aria-invalid={Boolean(result && !result.already)}
                      aria-describedby="popup-note"
                      className="h-12 w-full rounded-lg border border-[#7C8AA0] bg-white px-4 text-base placeholder:text-[#64748B] focus:border-[#1E3A8A] focus:outline-none focus:ring-4 focus:ring-[#1E3A8A]/20 disabled:opacity-60"
                    />
                    <input {...trap} />
                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#D4A017] text-base font-bold text-[#0F172A] transition-colors hover:bg-[#e6b32c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-70"
                    >
                      {loading && <Loader2 className="animate-spin" size={18} />}
                      {loading ? "Subscribing" : "Subscribe"}
                    </button>
                    <p
                      id="popup-note"
                      aria-live="polite"
                      className={`mt-3 flex min-h-[20px] items-center gap-1.5 text-sm ${
                        !result ? "text-[#5b6880]" : result.already ? "font-medium text-[#1E3A8A]" : "font-medium text-[#B42318]"
                      }`}
                    >
                      {result && (result.already ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />)}
                      {result?.message ?? "No spam. Unsubscribe anytime."}
                    </p>
                  </form>
                </>
              )}
            </div>

            <Dialog.Close
              aria-label="Close"
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F172A]/60 text-white transition-colors hover:bg-[#0F172A]/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4A017]"
            >
              <X size={20} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default NewsletterPopup;
