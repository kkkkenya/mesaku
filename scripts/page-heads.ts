import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

// Keep in step with the <Helmet> block in each page.
export const PAGE_HEADS = [
  {
    route: "events",
    title: "Events | MESA KU",
    description:
      "Upcoming MESA KU events at Kenyatta University: workshops, talks, industrial visits and engineering competitions.",
  },
  {
    route: "announcements",
    title: "News &amp; Announcements | MESA KU",
    description: "Latest news, updates and announcements from MESA KU at Kenyatta University.",
  },
  {
    route: "gallery",
    title: "Gallery | MESA KU",
    description: "Photo gallery from MESA KU events, workshops and activities at Kenyatta University.",
  },
];

const swap = (html: string, pattern: RegExp, value: string) => {
  if (!pattern.test(html)) throw new Error(`page-heads: nothing in index.html matches ${pattern}`);
  return html.replace(pattern, (_match, before: string, after: string) => `${before}${value}${after}`);
};

export const headFor = (html: string, page: (typeof PAGE_HEADS)[number]) => {
  let out = swap(html, /(<title>)[^<]*(<\/title>)/, page.title);
  for (const key of ['property="og:title"', 'name="twitter:title"'])
    out = swap(out, new RegExp(`(<meta ${key} content=")[^"]*(")`), page.title);
  for (const key of ['name="description"', 'property="og:description"', 'name="twitter:description"'])
    out = swap(out, new RegExp(`(<meta ${key} content=")[^"]*(")`), page.description);
  return swap(out, /(<meta property="og:url" content=")[^"]*(")/, `https://www.mesa.co.ke/${page.route}`);
};

/** Writes dist/<route>/index.html so crawlers that skip JavaScript still get each page's own title and description. */
export const pageHeads = (): Plugin => {
  let outDir = "dist";
  return {
    name: "page-heads",
    apply: "build",
    configResolved: (config) => {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle: () => {
      const html = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      for (const page of PAGE_HEADS) {
        fs.mkdirSync(path.join(outDir, page.route), { recursive: true });
        fs.writeFileSync(path.join(outDir, page.route, "index.html"), headFor(html, page));
      }
    },
  };
};
