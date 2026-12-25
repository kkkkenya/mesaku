import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { headFor, PAGE_HEADS } from "../../scripts/page-heads";

const html = fs.readFileSync("index.html", "utf8");
const files: Record<string, string> = { events: "Events", announcements: "Announcements", gallery: "Gallery" };

describe("page heads", () => {
  it.each(PAGE_HEADS)("$route gets its own head, matching its page component", (page) => {
    const out = headFor(html, page);
    expect(out).toContain(`<title>${page.title}</title>`);
    expect(out).toContain(`content="https://www.mesa.co.ke/${page.route}"`);
    expect(out.split(page.description).length - 1).toBe(3);

    const source = fs.readFileSync(`src/pages/${files[page.route]}.tsx`, "utf8");
    expect(source).toContain(`<title>${page.title.replace("&amp;", "&")}</title>`);
    expect(source).toContain(page.description);
  });
});
