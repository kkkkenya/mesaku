import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import heroBg from "@/assets/hero-bg.jpg";
import { JOIN_URL } from "@/data/site";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

const slides = [
  {
    title: "Mechanical Engineering Students Association, Kenyatta University",
    description:
      "MESA KU brings together mechanical engineering students at Kenyatta University through hands-on projects, industry workshops, engineering competitions, leadership development, and community events.",
  },
  {
    title: "Build. Compete. Lead.",
    description:
      "From design challenges to national competitions, you get to use what you learn in class on real engineering work.",
  },
  {
    title: "A Community That Moves You Forward",
    description:
      "Connect with mentors, industry partners and mechanical engineers working in Kenya and beyond.",
  },
];

const HeroSection = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const ref = useRef<HTMLElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const scrollTrigger = { trigger: ref.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to("[data-hero-photo]", { yPercent: 18, ease: "none", scrollTrigger });
      gsap.to("[data-hero-text]", { yPercent: 14, opacity: 0.2, ease: "none", scrollTrigger });
    });
  }, { scope: ref });

  useEffect(() => {
    const timer = setInterval(() => setActiveSlide((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, []);

  const slide = slides[activeSlide];

  return (
    <section
      id="hero"
      ref={ref}
      className="relative min-h-[600px] md:min-h-[85vh] flex items-end overflow-hidden pt-10 pb-12 md:pt-28 md:pb-16"
    >
      <img
        src={heroBg}
        data-hero-photo
        alt=""
        role="presentation"
        className="absolute inset-0 w-full h-full object-cover will-change-transform"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
      />
      <div className="absolute inset-0 bg-accent/70" />

      <div data-hero-text className="will-change-[transform,opacity] relative z-10 container mx-auto px-6">
        <div key={activeSlide}>
          <h1 className="font-heading text-[clamp(1.75rem,3.2vw+0.75rem,3.5rem)] text-primary-foreground font-bold leading-[1.15] max-w-3xl animate-fade-in-up">
            {slide.title}
          </h1>
          <p className="mt-4 text-primary-foreground/80 max-w-xl text-base md:text-lg leading-relaxed animate-fade-in-up animation-delay-200">
            {slide.description}
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3 animate-fade-in-up animation-delay-300">
          <a
            href={JOIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center bg-primary text-primary-foreground px-7 h-12 rounded-md font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Join MESA KU
          </a>
          <Link
            to="/events"
            className="inline-flex items-center justify-center border border-primary-foreground/60 text-primary-foreground bg-primary-foreground/10 backdrop-blur-sm px-7 h-12 rounded-md font-semibold text-sm hover:bg-primary-foreground/20 transition-colors"
          >
            See events
          </Link>
        </div>

        <div className="flex gap-2 mt-7 animate-fade-in animation-delay-400">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-3 rounded-full transition-all duration-300 ${
                activeSlide === i ? "bg-primary-foreground w-8" : "bg-primary-foreground/40 w-3"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
