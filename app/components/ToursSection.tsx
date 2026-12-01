"use client";
import Link from "next/link";
import { useInView } from "../hooks/useInView";
import { useSiteContent } from "../hooks/useSiteContent";
import { visibleTours } from "../../lib/tours";
import TourCard from "./TourCard";

// Home page teaser for the tours page; hidden until at least one tour is published.
export default function ToursSection() {
  const { ref, inView } = useInView();
  const content = useSiteContent();
  const tours = visibleTours(content.tours).slice(0, 8);
  if (tours.length === 0) return null;

  return (
    <section className="h-section">
      <div ref={ref} className="h-container h-container--wide">
        <div className="h-head h-head--split">
          <div>
            <p className="h-eyebrow">Experience Zanzibar</p>
            <h2 className="h-title">Tours &amp; excursions</h2>
            <p className="h-lead">Explore the island with our local team, from Stone Town&apos;s alleys to turquoise sandbanks.</p>
          </div>
          <Link href="/tours" className="h-btn h-btn--outline h-btn--sm">
            All tours
          </Link>
        </div>
        <div className={tours.length === 1 ? "pc-grid pc-grid--single" : "h-slider"}>
          {tours.map((tour, i) => (
            <TourCard key={tour.id} tour={tour} className={`h-reveal${inView ? " is-visible" : ""}`} style={{ transitionDelay: `${Math.min(i, 4) * 0.1}s` }} />
          ))}
        </div>
      </div>
    </section>
  );
}
