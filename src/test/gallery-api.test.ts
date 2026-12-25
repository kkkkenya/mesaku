import { describe, expect, it } from "vitest";
import { parseFolder, parseFolderName } from "../../api/gallery";

const entry = (id: string, href: string, icon: string, name: string) =>
  `<div class="flip-entry" id="entry-${id}" tabindex="0"><a href="https://drive.google.com/${href}"><img src="https://x/16/type/${icon}"/><div class="flip-entry-title">${name}</div></a></div>`;

describe("Drive gallery", () => {
  it.each([
    ["`Industrial Visit \u2013 Numerical Machining Complex \u2013 2026-04-30`", "Industrial Visit, Numerical Machining Complex", "2026-04-30"],
    ["cad modelling session graduate school Friday 26th march 2026", "CAD modelling session graduate school", "2026-03-26"],
    ["mesa 2026 handover", "MESA 2026 handover", null],
    ["Add-on talk", "Add-on talk", null],
    ["2026-01-05", "Photos", "2026-01-05"],
  ])("reads the folder name %s", (name, title, date) => {
    expect(parseFolderName(name)).toEqual({ title, date });
  });

  it("tells folders, photos (HEIC too) and other files apart", () => {
    const html = `<div class="flip-entries">${entry("a", "drive/folders/a", "x", "Tom &amp; co")}${entry("b", "file/d/b", "image/heif", "IMG.HEIC")}${entry("c", "file/d/c", "video/mp4", "clip.mp4")}</div>`;
    expect(parseFolder(html)).toEqual([
      { id: "a", name: "Tom & co", kind: "folder" },
      { id: "b", name: "IMG.HEIC", kind: "image" },
      { id: "c", name: "clip.mp4", kind: "other" },
    ]);
  });

  it("refuses a page that is not a folder listing", () => {
    expect(() => parseFolder("<html>Sign in</html>")).toThrow();
  });
});
