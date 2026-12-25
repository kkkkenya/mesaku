import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { DRIVE_FOLDER_URL, galleryImages } from "@/data/gallery";

export type Photo = { id: string; album: string; date: string | null; src: (width: number) => string; link: string | null };
export type Album = { id: string; title: string; date: string | null; url: string; photos: Photo[] };
type ApiAlbum = Omit<Album, "photos"> & { photos: string[] };

const drivePhoto = (id: string, album: ApiAlbum): Photo => ({
  id,
  album: album.title,
  date: album.date,
  src: (width) => `https://lh3.googleusercontent.com/d/${id}=w${width}`,
  link: `https://drive.google.com/file/d/${id}/view`,
});

/** Shown while Drive cannot be reached, so the gallery is never empty. */
const bundled: Album[] = [
  {
    id: "bundled",
    title: "MESA KU",
    date: null,
    url: DRIVE_FOLDER_URL,
    photos: galleryImages.map((img) => ({ id: img.name, album: img.name, date: null, src: () => img.src, link: null })),
  },
];

export function useGallery() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["gallery"],
    queryFn: async (): Promise<Album[]> => {
      const res = await fetch("/api/gallery");
      if (!res.ok) throw new Error(`Gallery answered ${res.status}`);
      const { albums } = (await res.json()) as { albums: ApiAlbum[] };
      return albums.map((a) => ({ ...a, photos: a.photos.map((id) => drivePhoto(id, a)) }));
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  return { albums: isError ? bundled : (data ?? []), loading: isPending, offline: isError };
}

/** Evenly spaced photos from every album in turn, so neighbours are rarely shots of the same moment. */
export function pickHighlights(albums: Album[], count: number): Photo[] {
  const picks: Photo[] = [];
  const rounds = Math.ceil(count / Math.max(1, albums.length));
  for (let round = 0; round < rounds; round++) {
    for (const album of albums) {
      const photo = album.photos[Math.floor(((round + 0.5) * album.photos.length) / rounds)];
      if (photo && !picks.includes(photo)) picks.push(photo);
    }
  }
  return picks.slice(0, count);
}

export const useHighlights = (albums: Album[], count: number) =>
  useMemo(() => pickHighlights(albums, count), [albums, count]);

export const formatAlbumDate = (date: string | null) =>
  date
    ? new Date(`${date}T12:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;
