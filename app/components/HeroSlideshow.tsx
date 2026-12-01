"use client";

import { useEffect, useState } from "react";

type HeroSlideshowProps = {
  images: string[];
  layerClassName: string;
  intervalMs?: number;
  showDots?: boolean;
  onActiveChange?: (index: number) => void;
};

const cssUrl = (url: string) => `url("${url.replace(/"/g, '\\"')}")`;

// Cross-fading background photos with a slow zoom. Stays on the first photo for visitors who prefer reduced motion.
export default function HeroSlideshow({ images, layerClassName, intervalMs = 6000, showDots = true, onActiveChange }: HeroSlideshowProps) {
  // Slides are kept in order (duplicates allowed) so indexes match the caller's slide list.
  const slides = images.map((image) => image.trim()).filter(Boolean);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const current = count > 0 ? active % count : 0;

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setActive((value) => (value + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs, paused]);

  useEffect(() => {
    onActiveChange?.(current);
  }, [current, onActiveChange]);

  // Preload the next photo so it is ready before it fades in.
  const nextImage = count > 1 ? slides[(current + 1) % count] : "";
  useEffect(() => {
    if (!nextImage) return;
    const next = new Image();
    next.src = nextImage;
  }, [nextImage]);

  if (count === 0) return null;

  return (
    <>
      {slides.map((image, index) => (
        <div
          key={`${image}-${index}`}
          className={`${layerClassName} hs-slide${index === current ? " is-active" : ""}`}
          style={{ backgroundImage: cssUrl(image) }}
          aria-hidden="true"
        />
      ))}
      {showDots && count > 1 ? (
        <div className="hs-dots" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {slides.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={index === current ? "is-active" : undefined}
              onClick={() => setActive(index)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              aria-label={`Show background photo ${index + 1} of ${count}`}
              aria-current={index === current}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
