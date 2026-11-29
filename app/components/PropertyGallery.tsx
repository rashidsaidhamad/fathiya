"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaImages, FaPlay, FaTimes } from "react-icons/fa";

type PropertyGalleryProps = {
  images: string[];
  title: string;
  videoUrl?: string;
};

const cssUrl = (url: string) => `url('${url.replace(/'/g, "%27")}')`;

export default function PropertyGallery({ images, title, videoUrl }: PropertyGalleryProps) {
  const photos = images.filter((image) => typeof image === "string" && image.trim());
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const isOpen = openIndex !== null;
  const hasVideo = Boolean(videoUrl?.trim());

  const step = useCallback(
    (direction: 1 | -1) => setOpenIndex((index) => (index === null ? index : (index + direction + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenIndex(null);
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, step]);

  if (photos.length === 0) {
    return <div className="pd-mosaic pd-mosaic--empty" aria-hidden="true">Archipelago</div>;
  }

  const tiles = photos.slice(0, 5);

  return (
    <>
      <div className={`pd-mosaic pd-mosaic--${Math.min(tiles.length, 5)}`}>
        {tiles.map((photo, index) => (
          <button
            key={`${photo}-${index}`}
            type="button"
            className="pd-mosaic__tile"
            onClick={() => setOpenIndex(index)}
            aria-label={`Open photo ${index + 1} of ${photos.length}`}
          >
            <span className="pd-mosaic__img" style={{ backgroundImage: cssUrl(photo) }} />
          </button>
        ))}
        <div className="pd-mosaic__actions">
          {hasVideo ? (
            <a className="pd-chip" href={videoUrl} target="_blank" rel="noreferrer">
              <FaPlay size={10} aria-hidden="true" /> Watch video
            </a>
          ) : null}
          <button type="button" className="pd-chip" onClick={() => setOpenIndex(0)}>
            <FaImages size={13} aria-hidden="true" /> {photos.length > 1 ? `Show all ${photos.length} photos` : "View photo"}
          </button>
        </div>
      </div>

      {isOpen ? (
        <div className="pd-lightbox" role="dialog" aria-modal="true" aria-label={`${title} photos`} onClick={() => setOpenIndex(null)}>
          <div className="pd-lightbox__top" onClick={(e) => e.stopPropagation()}>
            <span>
              {openIndex + 1} / {photos.length}
            </span>
            <button type="button" className="pd-lightbox__close" onClick={() => setOpenIndex(null)} aria-label="Close photos">
              <FaTimes size={16} aria-hidden="true" />
            </button>
          </div>
          <div
            className="pd-lightbox__stage"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const start = touchStartX.current;
              const end = e.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (start === null || end === undefined || Math.abs(end - start) < 40) return;
              step(end < start ? 1 : -1);
            }}
          >
            <div className="pd-lightbox__img" style={{ backgroundImage: cssUrl(photos[openIndex]) }} role="img" aria-label={`${title}, photo ${openIndex + 1}`} />
            {photos.length > 1 ? (
              <>
                <button type="button" className="pd-lightbox__nav pd-lightbox__nav--prev" onClick={() => step(-1)} aria-label="Previous photo">
                  <FaChevronLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" className="pd-lightbox__nav pd-lightbox__nav--next" onClick={() => step(1)} aria-label="Next photo">
                  <FaChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
          {photos.length > 1 ? (
            <div className="pd-lightbox__thumbs" onClick={(e) => e.stopPropagation()}>
              {photos.map((photo, index) => (
                <button
                  key={`${photo}-thumb-${index}`}
                  type="button"
                  className={index === openIndex ? "is-active" : undefined}
                  style={{ backgroundImage: cssUrl(photo) }}
                  onClick={() => setOpenIndex(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-current={index === openIndex}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
