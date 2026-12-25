import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import Lightbox from "@/components/gallery/Lightbox";
import PhotoImage from "@/components/gallery/PhotoImage";
import { DRIVE_FOLDER_URL } from "@/data/gallery";
import { useGallery, useHighlights, type Photo } from "@/lib/gallery";
import { MOTION_OK, ScrollTrigger, useReveal } from "@/lib/motion";

const TILES = 6;
const SWAP_MS = 2500;

/** Fades the next photo in over the last one, so a tile never goes blank between them. */
const SwapPhoto = ({ photo }: { photo: Photo }) => {
  const [layers, setLayers] = useState([photo]);
  useEffect(() => setLayers((l) => (l[l.length - 1].id === photo.id ? l : [l[l.length - 1], photo])), [photo]);
  return layers.map((p) => (
    <PhotoImage key={p.id} photo={p} width={700} alt="" className="absolute inset-0 h-full w-full object-cover group-hover:scale-105" />
  ));
};

const GallerySection = () => {
  const { albums, loading } = useGallery();
  const photos = useHighlights(albums, 24);
  const [tiles, setTiles] = useState(() => Array.from({ length: TILES }, (_, i) => i));
  const [open, setOpen] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const ref = useReveal([loading]);

  // While the grid is on screen, one tile at a time changes to a photo not yet showing.
  useEffect(() => {
    if (paused || open !== null || photos.length <= TILES || !window.matchMedia(MOTION_OK).matches) return;
    let step = 0;
    const timer = setInterval(() => {
      if (document.hidden || !ref.current || !ScrollTrigger.isInViewport(ref.current)) return;
      const slot = (step++ * 4) % (TILES + 1) % TILES;
      setTiles((now) => {
        let next = (Math.max(...now) + 1) % photos.length;
        while (now.includes(next)) next = (next + 1) % photos.length;
        return now.map((n, i) => (i === slot ? next : n));
      });
    }, SWAP_MS);
    return () => clearInterval(timer);
  }, [paused, open, photos.length, ref]);

  return (
    <section id="gallery" className="py-12 md:py-20 bg-white" ref={ref}>
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div data-reveal className="mb-10 md:mb-12">
          <p className="text-xs font-semibold tracking-widest text-yellow-600 uppercase mb-2">Gallery</p>
          <h2 className="font-heading text-2xl md:text-3xl lg:text-4xl font-bold text-navy">
            Our Work, Our People, Our Slightly Blurry Photos
          </h2>
          <p className="mt-3 max-w-2xl text-sm md:text-base text-muted-foreground">
            Photos from MESA KU events, from the polished to the candid. No stock photos and no staging, just MESA KU
            students at Kenyatta University.
          </p>
        </div>

        <div
          className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {loading
            ? tiles.map((n) => <div key={n} className="aspect-square animate-pulse rounded-lg bg-gray-100" />)
            : tiles.map((n, slot) => {
                const photo = photos[n];
                return (
                  photo && (
                    <button
                      key={slot}
                      type="button"
                      data-reveal="zoom"
                      onClick={() => setOpen(n)}
                      aria-label={`Open photo, ${photo.album}`}
                      className="group relative aspect-square overflow-hidden rounded-lg bg-[#1E3A8A]/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#D4A017]"
                    >
                      <SwapPhoto photo={photo} />
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-[#0F172A]/80 px-3 py-2 text-left text-sm font-medium text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        {photo.album}
                      </span>
                    </button>
                  )
                );
              })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mt-10">
          <Link
            to="/gallery"
            className="bg-blue-900 text-white px-6 h-12 inline-flex items-center rounded-lg text-base font-semibold hover:bg-blue-800 transition-colors"
          >
            View All Photos
          </Link>
          <a
            href={DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-blue-800 text-blue-800 bg-white px-6 h-12 rounded-lg text-base font-medium hover:bg-blue-50 transition-colors"
          >
            View on Google Drive <ExternalLink size={16} />
          </a>
        </div>
      </div>
      <Lightbox photos={photos} index={open} onChange={setOpen} />
    </section>
  );
};

export default GallerySection;
