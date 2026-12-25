import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { Photo } from "@/lib/gallery";

/** A photo that fades in once loaded and tries Drive's second address if the first is refused. */
const PhotoImage = ({
  photo,
  width,
  alt,
  className,
  eager = false,
  onReady,
}: {
  photo: Photo;
  width: number;
  alt: string;
  className?: string;
  eager?: boolean;
  onReady?: () => void;
}) => {
  // Fixed per tile, so a shuffle that changes a tile's size does not download it again.
  const [px] = useState(width);
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState(false);
  useEffect(() => {
    setLoaded(false);
    setRetry(false);
  }, [photo.id]);

  return (
    <img
      src={retry ? `https://drive.google.com/thumbnail?id=${photo.id}&sz=w${px}` : photo.src(px)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onLoad={() => {
        setLoaded(true);
        onReady?.();
      }}
      onError={() => photo.link && setRetry(true)}
      className={cn("transition-[opacity,transform] duration-500", loaded ? "opacity-100" : "opacity-0", className)}
    />
  );
};

export default PhotoImage;
