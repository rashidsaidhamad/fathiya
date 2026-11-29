"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSiteContent } from "../hooks/useSiteContent";

const stats = [
  {
    numeric: 3420,
    suffix: "",
    label: "Inventory who are committed to their management tasks",
  },
  {
    numeric: 2.73,
    suffix: "%",
    decimal: true,
    label: "Average mortgage rate paid by buyers who use our services",
  },
  {
    numeric: 5378,
    suffix: "",
    label: "Sales closed are committed to their management tasks",
  },
];

function AnimatedNumber({ numeric, suffix, decimal }: { numeric: number; suffix: string; decimal?: boolean }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const duration = 2000;
          const steps = 60;
          const increment = numeric / steps;
          let current = 0;
          let step = 0;
          const timer = setInterval(() => {
            step++;
            current = Math.min(current + increment, numeric);
            setDisplay(current);
            if (step >= steps) clearInterval(timer);
          }, duration / steps);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [numeric]);

  const formatted = decimal ? display.toFixed(2) : Math.round(display).toLocaleString();

  return <span ref={ref}>{formatted}{suffix}</span>;
}

export default function VideoStatsSection() {
  const content = useSiteContent();
  const videoSrc = content.videoSection.videoUrl;
  const posterImage = content.videoSection.backgroundImage;
  const clipDurationSeconds = 25;
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
  }, [videoSrc]);

  function handleVideoTimeUpdate(event: React.SyntheticEvent<HTMLVideoElement>) {
    const video = event.currentTarget;
    if (video.currentTime >= clipDurationSeconds) {
      video.currentTime = 0;
      void video.play();
    }
  }

  return (
    <>
      <section className="h-video">
        {videoSrc && !videoFailed ? (
          <video
            className="h-video__media"
            src={videoSrc}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={posterImage}
            onError={() => setVideoFailed(true)}
            onTimeUpdate={handleVideoTimeUpdate}
            onLoadedMetadata={(e) => {
              e.currentTarget.play().catch(() => {
                // Autoplay can be blocked; the poster image stays visible.
              });
            }}
            aria-hidden="true"
          />
        ) : (
          <div className="h-video__media" style={{ backgroundImage: `url('${posterImage}')` }} aria-hidden="true" />
        )}
        <div className="h-video__shade" aria-hidden="true" />

        <div className="h-container h-video__inner">
          <div className="h-video__copy">
            <p className="h-eyebrow">Archipelago Real Estate</p>
            <h2 className="h-title">Zanzibar Real Estate Business</h2>
            <p className="h-lead">
              Trusted property advisory for buying, selling, and investment opportunities across Zanzibar.
            </p>
            <div className="h-actions">
              <Link href="/contact" className="h-btn h-btn--primary">
                Start now
              </Link>
              <Link href="/properties" className="h-btn h-btn--light">
                View listings
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="h-stats" aria-label="Key figures">
        <div className="h-container">
          <div className="h-stats__card">
            {stats.map((stat) => (
              <div key={stat.label} className="h-stat">
                <p className="h-stat__value">
                  <AnimatedNumber numeric={stat.numeric} suffix={stat.suffix} decimal={stat.decimal} />
                </p>
                <p className="h-stat__label">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
