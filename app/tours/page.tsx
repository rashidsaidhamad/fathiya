"use client";
import { useMemo, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import TourCard from "../components/TourCard";
import { useSiteContent } from "../hooks/useSiteContent";
import { defaultSiteContent } from "../../lib/siteContent";
import { visibleTours } from "../../lib/tours";
import { toWhatsAppHref } from "../../lib/contactLinks";

const heroImage = "https://images.unsplash.com/photo-1586861635167-e5223aadc9fe?w=1800&q=80";
const ALL = "All tours";

export default function ToursPage() {
  const content = useSiteContent();
  const loaded = content !== defaultSiteContent;
  const tours = visibleTours(content.tours);
  const [category, setCategory] = useState(ALL);
  const categories = useMemo(() => [ALL, ...Array.from(new Set(tours.map((t) => t.category).filter(Boolean)))], [tours]);
  const shown = category === ALL ? tours : tours.filter((t) => t.category === category);
  const whatsappHref = toWhatsAppHref(content.contactActions.whatsapp, "Hello Archipelago, I would like to ask about your Zanzibar tours.");

  return (
    <>
      <Navbar forceWhite />
      <PageHero
        image={heroImage}
        images={content.toursHeroImages ?? []}
        eyebrow="Experience Zanzibar"
        title="Tours & excursions"
        lead="Discover Stone Town, spice farms, turquoise sandbanks and more. Book a tour with our local team and see the island at its best."
        crumbs={[{ label: "Home", href: "/" }, { label: "Tours" }]}
      />

      <section className="h-section">
        <div className="h-container h-container--wide">
          {categories.length > 2 ? (
            <div className="tl-filters" role="group" aria-label="Filter tours by category">
              {categories.map((item) => (
                <button key={item} type="button" className={`tl-filter${item === category ? " is-on" : ""}`} aria-pressed={item === category} onClick={() => setCategory(item)}>
                  {item}
                </button>
              ))}
            </div>
          ) : null}

          {shown.length > 0 ? (
            <div className="pc-grid">
              {shown.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          ) : loaded ? (
            <div className="bl-empty">
              <p>New tours are coming soon. Ask us about private excursions around Zanzibar.</p>
              <a href={whatsappHref} target="_blank" rel="noreferrer" className="h-btn h-btn--primary h-btn--sm">
                <FaWhatsapp size={16} aria-hidden="true" /> Ask on WhatsApp
              </a>
            </div>
          ) : null}

          <div className="tl-custom">
            <div>
              <strong>Planning something special?</strong>
              <span>We can arrange private and group tours, airport transfers and custom day trips.</span>
            </div>
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="h-btn h-btn--primary h-btn--sm">
              <FaWhatsapp size={16} aria-hidden="true" /> Plan a custom tour
            </a>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
