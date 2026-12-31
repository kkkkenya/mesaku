import { CLUB_EMAIL } from "@/data/site";
import { useReveal } from "@/lib/motion";
import kuasaLogo from "@/assets/partners/kuasa.png";
import acesLogo from "@/assets/partners/aces_ku.jpg";
import esaLogo from "@/assets/partners/esa_ku.jpg";
import ansysLogo from "@/assets/partners/ansys.png";
import speLogo from "@/assets/partners/spe.png";
import cezeriLogo from "@/assets/partners/cezeri_lab.png";
import fwsLogo from "@/assets/partners/4ws.png";

/** Heights differ so that wide and square logos carry the same visual weight. */
const sponsors = [
  { name: "KU Aerospace Students Association", logo: kuasaLogo, size: "h-12 md:h-16" },
  { name: "Association of Civil Engineering Students, Kenyatta University", logo: acesLogo, size: "h-20 md:h-28 rounded-lg" },
  { name: "Engineering Students Association, Kenyatta University", logo: esaLogo, size: "h-16 md:h-24" },
  { name: "Ansys", logo: ansysLogo, size: "h-11 md:h-14" },
  { name: "Society of Petroleum Engineers International", logo: speLogo, size: "h-20 md:h-28 rounded-lg" },
  { name: "4WS Enterprise", logo: fwsLogo, size: "h-14 md:h-20" },
  { name: "Cezeri Lab Ulaanbaatar", logo: cezeriLogo, size: "h-16 md:h-24" },
];

const SponsorsSection = () => {
  const ref = useReveal();

  return (
    <section ref={ref} id="partners" className="bg-white py-16 md:py-24">
      <style>{`@keyframes partners { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: no-preference) {
  .partners-row { animation: partners 45s linear infinite; }
  .partners-row:hover { animation-play-state: paused; }
}`}</style>
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div data-reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-heading text-3xl font-bold text-navy md:text-5xl">Our Partners & Sponsors</h2>
            <p className="mt-3 text-gray-600 md:text-lg">Organisations that work with and support MESA KU.</p>
          </div>
          <a
            href={`mailto:${CLUB_EMAIL}?subject=Partnering%20with%20MESA%20KU`}
            className="inline-flex h-12 shrink-0 items-center self-start rounded-lg border border-[#1E3A8A] px-6 font-semibold text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] md:self-auto"
          >
            Partner with us
          </a>
        </div>

        <div
          data-reveal
          className="mt-10 overflow-hidden motion-safe:[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] md:mt-14"
        >
          <div className="partners-row flex w-max will-change-transform motion-reduce:w-auto">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy > 0 || undefined}
                className={`flex shrink-0 items-center motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:gap-y-8 ${copy > 0 ? "motion-reduce:hidden" : ""}`}
              >
                {sponsors.map((s) => (
                  <li key={s.name} className="mr-14 shrink-0 md:mr-24">
                    <img src={s.logo} alt={copy > 0 ? "" : s.name} title={s.name} draggable={false} className={`w-auto max-w-none ${s.size}`} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SponsorsSection;
