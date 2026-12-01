"use client";
import { useEffect, useState } from "react";

// Returns a callback ref, so sections that render their content later (after site data loads) are still observed.
export function useInView(threshold = 0.15) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!node || inView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, inView, threshold]);

  return { ref: setNode, inView };
}
