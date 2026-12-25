import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatAlbumDate, type Album } from "@/lib/gallery";
import PhotoImage from "./PhotoImage";

const PEEK = 5;

/** An album cover. Moving the mouse across it flips through a few of its photos. */
const AlbumCard = ({ album, active, onSelect }: { album: Album; active: boolean; onSelect: () => void }) => {
  const [peek, setPeek] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const peeks = Array.from(
    { length: Math.min(PEEK, album.photos.length) },
    (_, i, n = Math.min(PEEK, album.photos.length)) => album.photos[Math.floor(((i + 0.5) * album.photos.length) / n)],
  );
  const cover = Math.floor(peeks.length / 2);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        setTouched(true);
        const box = e.currentTarget.getBoundingClientRect();
        setPeek(Math.min(peeks.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * peeks.length))));
      }}
      onPointerLeave={() => setPeek(null)}
      className={cn(
        "group relative aspect-[4/3] w-[240px] shrink-0 snap-start overflow-hidden rounded-xl bg-[#1E3A8A] text-left outline-offset-4 md:w-auto",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1E3A8A]",
        active && "outline outline-[3px] outline-[#D4A017]",
      )}
    >
      {peeks.map(
        (photo, i) =>
          (i === cover || touched) && (
            <PhotoImage
              key={photo.id}
              photo={photo}
              width={600}
              alt=""
              className={cn("absolute inset-0 h-full w-full object-cover", i !== (peek ?? cover) && "invisible")}
            />
          ),
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/30 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-4 text-white">
        <span className="block font-heading text-base font-bold leading-snug">{album.title}</span>
        <span className="mt-1 block text-sm text-white/80">
          {[formatAlbumDate(album.date), `${album.photos.length} photos`].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="absolute inset-x-3 top-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">
        {peeks.map((photo, i) => (
          <span key={photo.id} className={cn("h-1 flex-1 rounded-full", i === peek ? "bg-[#D4A017]" : "bg-white/50")} />
        ))}
      </span>
    </button>
  );
};

export default AlbumCard;
