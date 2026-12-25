import { Link } from "react-router-dom";
import mesaLogo from "@/assets/mesa-logo.png";
import { CLUB_EMAIL, JOIN_URL, SOCIAL_LINKS } from "@/data/site";
import { HUB_PROJECTS_URL } from "@/data/studyHub";

type FooterLink =
  | { label: string; to: string }
  | { label: string; href: string; external?: boolean };

const linkCols: { title: string; links: FooterLink[] }[] = [
  {
    title: "About Us",
    links: [
      { label: "Our Mission", to: "/#about" },
      { label: "History", to: "/#about" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Events", to: "/events" },
      { label: "Gallery", to: "/gallery" },
      // Until MESA has project pages of its own.
      { label: "Projects", href: HUB_PROJECTS_URL },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Membership", href: JOIN_URL, external: true },
      { label: "Volunteer", href: `mailto:${CLUB_EMAIL}` },
      { label: "Sponsorship", href: `mailto:${CLUB_EMAIL}` },
    ],
  },
];

const linkCls =
  "text-muted-foreground text-base hover:text-primary transition-colors min-h-[48px] inline-flex items-center";

const Footer = () => {
  return (
    <footer className="bg-surface pt-16 pb-6">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          <div className="flex items-start gap-2">
            <img
              src={mesaLogo}
              alt="MESA KU - Mechanical Engineering Students Association Kenyatta University logo"
              className="h-10 w-auto"
            />
            <span className="font-heading text-xl font-bold text-navy">MESA</span>
          </div>

          {linkCols.map((col) => (
            <div key={col.title}>
              <h4 className="font-body text-sm font-semibold text-navy mb-4 tracking-wide">
                {col.title}
              </h4>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {"to" in link ? (
                      <Link to={link.to} className={linkCls}>
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        className={linkCls}
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
          {SOCIAL_LINKS.length > 0 && (
            <div className="flex gap-4">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
          <a
            href={`mailto:${CLUB_EMAIL}`}
            className="hover:text-primary transition-colors min-h-[48px] flex items-center text-sm md:ml-auto"
          >
            {CLUB_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
