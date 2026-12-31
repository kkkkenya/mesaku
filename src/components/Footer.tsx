import { Mail, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import mesaLogo from "@/assets/mesa-logo.png";
import { CLUB_EMAIL, JOIN_URL, SOCIAL_LINKS, WHATSAPP_NUMBER } from "@/data/site";
import { HUB_PROJECTS_URL } from "@/data/studyHub";

type FooterLink = { label: string; to: string } | { label: string; href: string; external?: boolean };

const mailto = (subject: string) => `mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(subject)}`;

const linkCols: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Events", to: "/events" },
      { label: "Announcements", to: "/announcements" },
      { label: "Gallery", to: "/gallery" },
      { label: "Merch", to: "/#merchandise" },
      // Until MESA has project pages of its own.
      { label: "Projects", href: HUB_PROJECTS_URL },
    ],
  },
  {
    title: "About us",
    links: [
      { label: "Our mission", to: "/#about" },
      { label: "Executive board", to: "/#executive-board" },
      { label: "Partners", to: "/#partners" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { label: "Membership", href: JOIN_URL, external: true },
      { label: "Newsletter", to: "/#newsletter" },
      { label: "Volunteer", href: mailto("Volunteering with MESA KU") },
      { label: "Sponsorship", href: mailto("Sponsoring MESA KU") },
    ],
  },
];

const focusCls = "rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A017]";
const linkCls = `inline-flex min-h-[44px] items-center text-white/75 underline-offset-4 decoration-[#D4A017] decoration-2 transition-colors hover:text-white hover:underline ${focusCls}`;
const outside = { target: "_blank", rel: "noopener noreferrer" };

// 254792180744 is dialled as 0792 180 744 in Kenya.
const localNumber = WHATSAPP_NUMBER.replace(/^254(\d{3})(\d{3})(\d{3})$/, "0$1 $2 $3");

const Footer = () => (
  <footer className="bg-[#0F172A] pb-8 pt-14 text-white md:pt-20">
    <div className="mx-auto max-w-6xl px-4 md:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.15fr_2fr] lg:gap-20">
        <div>
          <div className="flex items-center gap-4">
            <img src={mesaLogo} alt="" className="h-14 w-auto rounded-lg bg-white p-1" />
            <span className="font-heading text-3xl font-bold">MESA KU</span>
          </div>
          <p className="mt-5 max-w-sm leading-relaxed text-white/75">
            Mechanical Engineering Students Association, Kenyatta University
          </p>
          <a
            href={JOIN_URL}
            {...outside}
            className={`mt-6 inline-flex h-12 items-center rounded-lg bg-[#D4A017] px-6 font-bold text-[#0F172A] transition-colors hover:bg-[#e6b32c] ${focusCls}`}
          >
            Join MESA KU
          </a>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {linkCols.map((col) => (
            <div key={col.title}>
              <h3 className="font-heading text-lg font-bold">{col.title}</h3>
              <ul className="mt-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {"to" in link ? (
                      <Link to={link.to} className={linkCls}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} {...(link.external ? outside : {})} className={linkCls}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-12 flex flex-col gap-x-8 border-t border-white/15 pt-5 text-sm md:flex-row md:items-center">
        <a href={`mailto:${CLUB_EMAIL}`} className={`${linkCls} gap-2.5`}>
          <Mail size={18} aria-hidden="true" className="shrink-0 text-[#D4A017]" />
          {CLUB_EMAIL}
        </a>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}`} {...outside} className={`${linkCls} gap-2.5`}>
          <MessageCircle size={18} aria-hidden="true" className="shrink-0 text-[#D4A017]" />
          WhatsApp {localNumber}
        </a>
        {SOCIAL_LINKS.map((s) => (
          <a key={s.label} href={s.url} {...outside} className={linkCls}>
            {s.label}
          </a>
        ))}
        <p className="mt-3 text-white/60 md:ml-auto md:mt-0">© {new Date().getFullYear()} MESA KU</p>
      </div>
    </div>
  </footer>
);

export default Footer;
