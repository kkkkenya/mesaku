import { useRef } from "react";
import { gearPath, pitchRadius } from "@/lib/gear";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";

const MODULE = 10;
const BIG = 32;
const SMALL = 12;
const MESH_ANGLE = 40; // where the small gear sits, clockwise from 3 o'clock
const distance = pitchRadius(BIG, MODULE) + pitchRadius(SMALL, MODULE);
const smallX = distance * Math.cos((MESH_ANGLE * Math.PI) / 180);
const smallY = distance * Math.sin((MESH_ANGLE * Math.PI) / 180);

/** Angle that puts a gap of the small gear exactly where a tooth of the big one arrives. */
const smallAngle = (big: number) =>
  MESH_ANGLE + 180 - (360 / SMALL) * (0.5 - (MESH_ANGLE - big) / (360 / BIG));

const bigPath = gearPath(BIG, MODULE);
const smallPath = gearPath(SMALL, MODULE);
const around = (count: number) => Array.from({ length: count }, (_, i) => (i * 360) / count);

/** The MESA KU gear: turns slowly by itself and faster as the page scrolls, driving a small brass gear. */
const MesaGear = () => {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const bigs = gsap.utils.toArray<SVGGElement>("[data-big]", ref.current);
      const smalls = gsap.utils.toArray<SVGGElement>("[data-small]", ref.current);

      gsap.matchMedia().add(MOTION_OK, () => {
        const angle = { idle: 0, scroll: 0 };
        const draw = () => {
          const big = angle.idle + angle.scroll;
          bigs.forEach((el) => el.setAttribute("transform", `rotate(${big.toFixed(2)})`));
          smalls.forEach((el) => el.setAttribute("transform", `rotate(${smallAngle(big).toFixed(2)})`));
        };
        // Three turns of the big gear are eight of the small one, so the loop has no jump.
        const idle = gsap.to(angle, { idle: 1080, duration: 108, ease: "none", repeat: -1, paused: true, onUpdate: draw });
        ScrollTrigger.create({
          trigger: ref.current,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => idle.paused(!self.isActive),
          onUpdate: (self) => {
            angle.scroll = self.progress * 200;
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <svg
      ref={ref}
      viewBox="-174 -174 424 394"
      className="block w-full max-w-[400px] mx-auto"
      role="img"
      aria-label="MESA KU, established 2022"
    >
      <defs>
        <radialGradient id="mg-navy" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="170">
          <stop offset="0.5" stopColor="#24427f" />
          <stop offset="1" stopColor="#1a2f5a" />
        </radialGradient>
        <radialGradient id="mg-brass" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="70">
          <stop offset="0.3" stopColor="#edc04a" />
          <stop offset="1" stopColor="#D4A017" />
        </radialGradient>
        <path id="mg-top" d="M -66 0 A 66 66 0 0 1 66 0" />
        <path id="mg-bottom" d="M -77 0 A 77 77 0 0 0 77 0" />
      </defs>

      {/* Small brass gear */}
      <g transform={`translate(${smallX.toFixed(2)} ${smallY.toFixed(2)})`}>
        <g transform="translate(4 6)">
          <g data-small transform={`rotate(${smallAngle(0).toFixed(2)})`}>
            <path d={smallPath} fill="#8f6a0c" />
          </g>
        </g>
        <g data-small transform={`rotate(${smallAngle(0).toFixed(2)})`}>
          <path d={smallPath} fill="url(#mg-brass)" />
          <circle r="38" fill="none" stroke="#b98a10" strokeWidth="2" />
          <path d="M -5 -14.1 V -21 H 5 V -14.1 A 15 15 0 1 1 -5 -14.1 Z" fill="#fff" />
        </g>
      </g>

      {/* Big navy gear */}
      <g transform="translate(4 6)">
        <g data-big>
          <path d={bigPath} fill="#0d1a36" />
        </g>
      </g>
      <g data-big>
        <path d={bigPath} fill="url(#mg-navy)" />
        <circle r="139" fill="none" stroke="#4a69ab" strokeWidth="1.5" />
        {around(8).map((a) => (
          <circle key={a} r="13" cx="117" transform={`rotate(${a})`} fill="#fff" stroke="#0d1a36" strokeWidth="3" />
        ))}
      </g>
      <circle r="95" fill="#1a2f5a" stroke="#D4A017" strokeWidth="2.5" />
      <g data-big>
        <circle r="45" fill="#24427f" stroke="#0d1a36" strokeWidth="3" />
        <path d="M -8 -26.8 V -37 H 8 V -26.8 A 28 28 0 1 1 -8 -26.8 Z" fill="#fff" />
      </g>

      {/* The lettering stays level while the gear turns */}
      <g fill="#fff" fontWeight="700" className="font-heading">
        <text fontSize="21" letterSpacing="4">
          <textPath href="#mg-top" startOffset="50%" textAnchor="middle">MESA · KU</textPath>
        </text>
        <text fontSize="16" letterSpacing="3">
          <textPath href="#mg-bottom" startOffset="50%" textAnchor="middle">EST. 2022</textPath>
        </text>
      </g>
    </svg>
  );
};

export default MesaGear;
