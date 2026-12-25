import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, ExternalLink, Pause, Play, Shuffle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import AlbumCard from "@/components/gallery/AlbumCard";
import Lightbox from "@/components/gallery/Lightbox";
import PhotoImage from "@/components/gallery/PhotoImage";
import PhotoStrip from "@/components/gallery/PhotoStrip";
import { DRIVE_FOLDER_URL } from "@/data/gallery";
import { pickHighlights, useGallery, useHighlights, type Photo } from "@/lib/gallery";
import { Flip, gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";

const PAGE = 24;
// One large tile in every twelve, on alternating sides.
const isLarge = (i: number) => i % 12 === 0 || i % 12 === 7;

const Gallery = () => {
  const { albums, loading, offline } = useGallery();
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const [viewer, setViewer] = useState<{ photos: Photo[]; index: number | null }>({ photos: [], index: null });
  const [mixed, setMixed] = useState<Photo[] | null>(null);
  const [stripsPaused, setStripsPaused] = useState(false);
  const before = useRef<Flip.FlipState | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const animated = useRef(0);

  const album = albums.find((a) => a.id === params.get("album"));
  const total = albums.reduce((sum, a) => sum + a.photos.length, 0);
  const photos = useMemo(() => {
    if (album) return album.photos;
    // Everything, opening with a mix from each album.
    const first = pickHighlights(albums, 12);
    return [...first, ...albums.flatMap((a) => a.photos).filter((p) => !first.includes(p))];
  }, [album, albums]);
  // Shuffling reorders what is on screen; photos loaded later join at the end.
  const ordered = useMemo(() => (mixed ? [...mixed, ...photos.filter((p) => !mixed.includes(p))] : photos), [mixed, photos]);
  const visible = ordered.slice(0, shown);

  const highlights = useHighlights(albums, 24);
  const strips = useMemo(() => [highlights.slice(0, 12), highlights.slice(12)], [highlights]);

  const shuffle = () => {
    const tiles = gsap.utils.toArray<HTMLElement>("[data-tile]", grid.current);
    gsap.set(tiles, { clearProps: "opacity,transform" });
    if (window.matchMedia(MOTION_OK).matches) before.current = Flip.getState(tiles);
    setMixed(gsap.utils.shuffle([...visible]));
  };

  // The tiles have their new places now: glide each one there from where it was.
  useLayoutEffect(() => {
    if (!before.current) return;
    Flip.from(before.current, { duration: 0.8, ease: "power3.inOut", stagger: 0.012, scale: true });
    before.current = null;
  }, [mixed]);

  const select = (id: string | null) => {
    animated.current = 0;
    setShown(PAGE);
    setMixed(null);
    setParams(id ? { album: id } : {}, { replace: true, preventScrollReset: true });
  };

  // Only tiles that were just added animate in.
  useGSAP(
    () => {
      const tiles = gsap.utils.toArray<HTMLElement>("[data-tile]", grid.current).slice(animated.current);
      animated.current += tiles.length;
      if (!tiles.length || !window.matchMedia(MOTION_OK).matches) return;
      gsap.set(tiles, { opacity: 0, y: 26, scale: 0.96 });
      ScrollTrigger.batch(tiles, {
        start: "top 95%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out", stagger: 0.05, clearProps: "opacity,transform" }),
      });
    },
    { scope: grid, dependencies: [album?.id, shown, photos] },
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Helmet>
        <title>Gallery | MESA KU</title>
        <meta name="description" content="Photo gallery from MESA KU events, workshops and activities at Kenyatta University." />
        <link rel="canonical" href="https://www.mesa.co.ke/gallery" />
        <meta property="og:title" content="Gallery | MESA KU" />
        <meta property="og:description" content="Photo gallery from MESA KU events, workshops and activities at Kenyatta University." />
        <meta property="og:url" content="https://www.mesa.co.ke/gallery" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          name: "MESA KU Gallery",
          url: "https://www.mesa.co.ke/gallery",
          description: "Photos from MESA KU events and activities at Kenyatta University.",
          numberOfItems: total || undefined,
          isPartOf: { "@type": "WebSite", name: "MESA KU", url: "https://www.mesa.co.ke" },
        })}</script>
      </Helmet>
      <SmoothScroll />
      <Navbar />
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 md:px-8 pt-24">
          <Link to="/" className="inline-flex items-center gap-1 text-[#1E3A8A] text-sm hover:underline mb-6 min-h-[44px]">
            <ArrowLeft size={16} /> Back to Home
          </Link>

          <h1 className="text-center text-3xl md:text-4xl font-bold text-[#1E3A8A]">Gallery</h1>
          <p className="text-center text-gray-600 mt-2 mb-8">
            Moments from MESA KU events and activities. Pick an album to see one event.
          </p>
        </div>

        {!offline && (
          <div className="relative mb-10 space-y-3 overflow-hidden">
            {loading ? (
              <div className="h-[268px] bg-gray-100 md:h-[364px]" />
            ) : (
              strips.map((row, i) => (
                <PhotoStrip
                  key={i}
                  photos={row}
                  reverse={i === 1}
                  paused={stripsPaused}
                  onOpen={(photo) => setViewer({ photos: highlights, index: highlights.indexOf(photo) })}
                />
              ))
            )}
            <button
              type="button"
              onClick={() => setStripsPaused((p) => !p)}
              aria-label={stripsPaused ? "Start the moving photos" : "Stop the moving photos"}
              className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F172A]/80 text-white hover:bg-[#0F172A] motion-reduce:hidden"
            >
              {stripsPaused ? <Play size={18} /> : <Pause size={18} />}
            </button>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 md:px-8 pb-16">

          {!offline && (
            <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 py-2 scroll-px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
              {loading
                ? Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="aspect-[4/3] w-[240px] shrink-0 animate-pulse rounded-xl bg-gray-100 md:w-auto" />
                  ))
                : albums.map((a) => (
                    <AlbumCard key={a.id} album={a} active={a === album} onSelect={() => select(a === album ? null : a.id)} />
                  ))}
            </div>
          )}

          <div className="mt-8 mb-4 flex min-h-[44px] flex-wrap items-center justify-between gap-x-4" aria-live="polite">
            <h2 className="font-heading text-xl font-bold text-navy">{album ? album.title : "All photos"}</h2>
            <div className="flex items-center gap-4">
              {album ? (
                <button type="button" onClick={() => select(null)} className="min-h-[44px] text-sm font-semibold text-[#1E3A8A] underline underline-offset-4">
                  Show all photos
                </button>
              ) : (
                !loading && <p className="text-sm text-gray-600">{photos.length} photos</p>
              )}
              {!loading && (
                <button
                  type="button"
                  onClick={shuffle}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-navy transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                >
                  <Shuffle size={16} /> Shuffle
                </button>
              )}
            </div>
          </div>

          <div ref={grid} key={album?.id ?? "all"} className="grid grid-flow-dense grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {loading &&
              Array.from({ length: 12 }, (_, i) => (
                <div key={i} className={cn("aspect-square animate-pulse rounded-lg bg-gray-100", isLarge(i) && "col-span-2 row-span-2")} />
              ))}
            {visible.map((photo, i) => (
              <button
                key={photo.id}
                type="button"
                data-tile
                onClick={() => setViewer({ photos: ordered, index: i })}
                aria-label={`Open photo ${i + 1}, ${photo.album}`}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-lg bg-[#1E3A8A]/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#D4A017]",
                  isLarge(i) && "col-span-2 row-span-2",
                )}
              >
                <PhotoImage photo={photo} width={isLarge(i) ? 900 : 480} alt="" className="h-full w-full object-cover group-hover:scale-105" />
                {!album && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-[#0F172A]/80 px-3 py-2 text-left text-sm font-medium text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                    {photo.album}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {shown < photos.length && (
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className="h-12 rounded-lg bg-[#1E3A8A] px-6 text-base font-semibold text-white transition-colors hover:bg-[#15498f]"
              >
                Show more ({photos.length - shown} left)
              </button>
            )}
            <a
              href={album?.url ?? DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border-[1.5px] border-[#1E3A8A] text-[#1E3A8A] bg-white px-6 h-12 rounded-lg text-base font-medium hover:bg-[#1E3A8A]/5 transition-colors"
            >
              Open in Google Drive <ExternalLink size={16} />
            </a>
          </div>
        </div>
      </main>
      <Footer />
      <Lightbox photos={viewer.photos} index={viewer.index} onChange={(index) => setViewer((v) => ({ ...v, index }))} />
    </div>
  );
};

export default Gallery;
