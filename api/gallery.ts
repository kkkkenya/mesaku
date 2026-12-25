/**
 * GET /api/gallery: the club's public Google Drive photo folder as albums.
 * Every subfolder is an album; photos lying loose in the main folder become one more.
 * Reads Drive's public folder view, so it needs no key. The folder must stay shared
 * as "Anyone with the link".
 */
const ROOT_FOLDER = "1QQne18fymmmIZZFYGypddydKLPfoAjYd";
const FRESH_MS = 10 * 60 * 1000;

export type Album = { id: string; title: string; date: string | null; url: string; photos: string[] };
type Entry = { id: string; name: string; kind: "folder" | "image" | "other" };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ISO_DATE = /\b(20\d\d)-(\d\d)-(\d\d)\b/;
const LONG_DATE =
  /\b(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*,?\s+(20\d\d)\b/i;
const UPPERCASE = new Set(["agm", "cad", "cam", "cnc", "ku", "mesa"]);

const decode = (text: string) =>
  text
    .replace(/&#(\d+);/g, (_m, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Turns a Drive folder name into a title and, when the name holds one, an ISO date. */
export function parseFolderName(name: string): { title: string; date: string | null } {
  let date: string | null = null;
  let rest = name.replace(/`/g, " ");
  const iso = rest.match(ISO_DATE);
  const long = rest.match(LONG_DATE);
  if (iso) {
    date = iso[0];
    rest = rest.replace(ISO_DATE, " ");
  } else if (long) {
    const month = MONTHS.indexOf(long[2].toLowerCase()) + 1;
    date = `${long[3]}-${String(month).padStart(2, "0")}-${long[1].padStart(2, "0")}`;
    rest = rest.replace(LONG_DATE, " ");
  }
  const title = rest
    .split(/\s+[-\u2013\u2014|]+(?:\s+|$)/)
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(", ")
    .replace(/[A-Za-z]+/g, (word) => (UPPERCASE.has(word.toLowerCase()) ? word.toUpperCase() : word));
  return { title: title.charAt(0).toUpperCase() + title.slice(1) || "Photos", date };
}

export function parseFolder(html: string): Entry[] {
  if (!html.includes("flip-entries")) throw new Error("Drive returned an unexpected page");
  return html
    .split('<div class="flip-entry" ')
    .slice(1)
    .flatMap((block) => {
      const id = block.match(/id="entry-([\w-]+)"/)?.[1];
      if (!id) return [];
      const kind = block.includes("/drive/folders/") ? "folder" : block.includes("/type/image/") ? "image" : "other";
      return [{ id, name: decode(block.match(/flip-entry-title">([^<]*)</)?.[1] ?? ""), kind }];
    });
}

async function listFolder(id: string): Promise<Entry[]> {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Drive answered ${res.status}`);
  return parseFolder(await res.text());
}

const folderUrl = (id: string) => `https://drive.google.com/drive/folders/${id}`;
const imageIds = (entries: Entry[]) => entries.filter((e) => e.kind === "image").map((e) => e.id);

export async function loadAlbums(): Promise<{ albums: Album[]; complete: boolean }> {
  const root = await listFolder(ROOT_FOLDER);
  const folders = root.filter((e) => e.kind === "folder");
  const results = await Promise.allSettled(folders.map((f) => listFolder(f.id)));

  const albums = folders.flatMap((folder, i): Album[] => {
    const result = results[i];
    if (result.status === "rejected") return [];
    return [{ id: folder.id, ...parseFolderName(folder.name), url: folderUrl(folder.id), photos: imageIds(result.value) }];
  });
  albums.push({ id: ROOT_FOLDER, title: "More photos", date: null, url: folderUrl(ROOT_FOLDER), photos: imageIds(root) });

  return {
    // Dated albums first, newest at the top; the rest keep Drive's order.
    albums: albums.filter((a) => a.photos.length > 0).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
    complete: results.every((r) => r.status === "fulfilled"),
  };
}

let cache: { at: number; body: string } | null = null;

export async function GET(): Promise<Response> {
  const headers = { "Content-Type": "application/json; charset=utf-8" };
  // Vercel's edge serves the copy for 10 minutes, then refreshes it in the background.
  const cached = { ...headers, "Cache-Control": "public, max-age=60, s-maxage=600, stale-while-revalidate=86400" };
  if (cache && Date.now() - cache.at < FRESH_MS) return new Response(cache.body, { headers: cached });

  try {
    const { albums, complete } = await loadAlbums();
    if (!albums.length) throw new Error("No photos found");
    const body = JSON.stringify({ albums });
    if (complete) cache = { at: Date.now(), body };
    return new Response(body, { headers: complete ? cached : { ...headers, "Cache-Control": "public, s-maxage=30" } });
  } catch (err) {
    console.error("gallery:", err);
    if (cache) return new Response(cache.body, { headers: { ...headers, "Cache-Control": "public, s-maxage=30" } });
    return new Response(JSON.stringify({ error: "The photo folder could not be read." }), {
      status: 502,
      headers: { ...headers, "Cache-Control": "no-store" },
    });
  }
}
