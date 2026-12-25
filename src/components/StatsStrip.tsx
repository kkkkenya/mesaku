import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

const stats = [
  { from: 2000, value: 2022, suffix: "", label: "Year Founded" },
  { from: 0, value: 200, suffix: "+", label: "Members" },
  { from: 0, value: 30, suffix: "+", label: "Events Held" },
  { from: 0, value: 10, suffix: "+", label: "Projects Completed" },
];

const StatsStrip = () => {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-count]", ref.current).forEach((el, i) => {
          const stat = stats[i];
          const count = { n: stat.from };
          const show = () => (el.textContent = `${Math.round(count.n)}${stat.suffix}`);
          show();
          gsap.to(count, {
            n: stat.value,
            duration: 1.6,
            delay: i * 0.1,
            ease: "power2.out",
            onUpdate: show,
            scrollTrigger: { trigger: ref.current, start: "top 95%", once: true },
          });
          return undefined;
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="w-full bg-[#1E3A8A] py-6">
      <div className="max-w-6xl mx-auto px-4 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="text-3xl font-bold text-white tabular-nums">
              <span className="sr-only">{`${s.value}${s.suffix}`}</span>
              <span data-count aria-hidden="true">{`${s.value}${s.suffix}`}</span>
            </p>
            <p className="text-sm text-blue-200 mt-1">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsStrip;
