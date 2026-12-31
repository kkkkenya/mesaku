import { useRef } from "react";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import newsletterBg from "@/assets/newsletter-bg.jpg";
import mesaLogo from "@/assets/mesa-logo.png";
import PhotoImage from "@/components/gallery/PhotoImage";
import { useGallery } from "@/lib/gallery";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useSubscribe } from "@/lib/subscribe";

const inside = ["Upcoming events and industrial visits", "Workshops and competitions", "Opportunities for engineering students"];

const NewsletterSection = () => {
  const ref = useRef<HTMLElement>(null);
  const { email, setEmail, loading, result, submit, trap } = useSubscribe();
  const { albums } = useGallery();
  const latest = albums[0];
  const photo = latest?.photos[Math.floor(latest.photos.length / 2)];

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          "[data-parallax]",
          { yPercent: -7, scale: 1.16 },
          { yPercent: 7, scale: 1.16, ease: "none", scrollTrigger: { trigger: ref.current, scrub: true } },
        );
        // The letter is pulled up out of its envelope as the section scrolls in.
        gsap.fromTo(
          "[data-letter]",
          { yPercent: 62, rotation: 0 },
          {
            yPercent: 0,
            rotation: -2.5,
            ease: "power1.out",
            scrollTrigger: { trigger: "[data-envelope]", start: "top 85%", end: "top 25%", scrub: 0.6 },
          },
        );
        gsap.from("[data-copy] > *", {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: { trigger: "[data-copy]", start: "top 82%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <section id="newsletter" ref={ref} className="relative overflow-hidden bg-[#0F172A] py-16 md:py-24">
      <img
        src={newsletterBg}
        data-parallax
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-25 will-change-transform"
        decoding="async"
        loading="lazy"
      />

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 md:grid-cols-2 md:gap-16 md:px-8">
        <div data-copy>
          <h2 className="font-heading text-3xl font-bold leading-tight text-white lg:text-5xl">Stay Updated with MESA</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/80 md:text-lg">
            Our newsletter lands about twice a month. It tells you what is coming up in time for you to plan for it.
          </p>

          {result?.ok ? (
            <div role="status" className="mt-8 flex max-w-md items-start gap-3 rounded-lg bg-white p-5 text-[#12203A]">
              <CheckCircle className="mt-0.5 shrink-0 text-green-700" size={24} />
              <div>
                <p className="font-bold">{result.pending ? "One more step" : "You're subscribed"}</p>
                <p className="mt-1 text-sm text-[#44536B]">
                  {result.pending
                    ? `We sent a confirmation email to ${email}. Open it to rejoin the list.`
                    : `Look out for the next issue at ${email}.`}
                </p>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="relative mt-8 max-w-md">
              <label htmlFor="newsletter-email" className="mb-2 block text-sm font-semibold text-white">
                Email address
              </label>
              <div className="flex flex-col gap-2 rounded-xl sm:flex-row sm:bg-white sm:p-1.5 sm:focus-within:ring-4 sm:focus-within:ring-[#D4A017]/60">
                <input
                  id="newsletter-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@students.ku.ac.ke"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  aria-invalid={Boolean(result && !result.ok && !result.already)}
                  aria-describedby="newsletter-note"
                  className="h-12 min-w-0 rounded-lg bg-white px-4 text-base text-[#12203A] placeholder:text-[#64748B] focus:outline-none focus:ring-4 focus:ring-[#D4A017]/60 disabled:opacity-60 sm:flex-1 sm:focus:ring-0"
                />
                <input {...trap} />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#D4A017] px-6 text-base font-bold text-[#0F172A] transition-colors hover:bg-[#e6b32c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70"
                >
                  {loading && <Loader2 className="animate-spin" size={18} />}
                  {loading ? "Subscribing" : "Subscribe"}
                </button>
              </div>
              <p id="newsletter-note" aria-live="polite" className="mt-3 flex min-h-[24px] items-center gap-2 text-sm text-white/75">
                {result && !result.ok ? (
                  <span className={`inline-flex items-center gap-2 font-medium ${result.already ? "text-white" : "text-red-300"}`}>
                    <AlertCircle size={16} /> {result.message}
                  </span>
                ) : (
                  "No spam. Unsubscribe anytime."
                )}
              </p>
            </form>
          )}
        </div>

        {/* A sample issue coming out of an envelope */}
        <div data-envelope aria-hidden="true" className="relative mx-auto w-full max-w-[420px] pb-2">
          <div className="absolute inset-x-0 bottom-0 h-[46%] rounded-b-xl bg-[#16295f]" />
          <div data-letter className="relative mx-7 origin-bottom -rotate-[2.5deg] bg-white pb-28 text-[#12203A] shadow-2xl">
            <div className="flex items-center gap-2 border-b-4 border-[#D4A017] bg-[#1E3A8A] px-5 py-3">
              <img src={mesaLogo} alt="" className="h-7 w-auto rounded bg-white" />
              <span className="font-heading text-sm font-bold text-white">MESA KU Newsletter</span>
            </div>
            <div className="aspect-[16/9] overflow-hidden bg-[#1E3A8A]/10">
              {photo && <PhotoImage photo={photo} width={700} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="px-5 pt-4">
              <p className="font-heading text-lg font-bold leading-snug">{latest && latest.id !== "bundled" ? latest.title : "What's on at MESA KU"}</p>
              <ul className="mt-3 space-y-2 text-sm text-[#44536B]">
                {inside.map((line) => (
                  <li key={line} className="border-t border-gray-200 pt-2">{line}</li>
                ))}
              </ul>
            </div>
          </div>
          {/* Front of the envelope */}
          <svg viewBox="0 0 420 150" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[30%] w-full drop-shadow-lg">
            <path d="M0 0 L210 92 L420 0 V138 Q420 150 408 150 H12 Q0 150 0 138 Z" fill="#24427f" />
            <path d="M4 147 L166 72 M416 147 L254 72" stroke="#16295f" strokeWidth="2" fill="none" />
          </svg>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
