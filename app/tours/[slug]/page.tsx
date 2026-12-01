import Link from "next/link";
import { FaCheck, FaClock, FaMapMarkerAlt, FaTimes, FaUsers, FaWhatsapp } from "react-icons/fa";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import FaqSection from "../../components/FaqSection";
import PropertyGallery from "../../components/PropertyGallery";
import TourBookingForm from "../../components/TourBookingForm";
import TourCard from "../../components/TourCard";
import { getSiteContent } from "../../../lib/contentStore";
import { toWhatsAppHref } from "../../../lib/contactLinks";
import { sanitizeRichText } from "../../../lib/sanitizeRichText";
import { visibleTours } from "../../../lib/tours";

export default async function TourDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getSiteContent();
  const tours = visibleTours(content.tours);
  const tour = tours.find((item) => item.slug === slug);

  if (!tour) {
    return (
      <>
        <Navbar forceWhite />
        <main className="pd-missing">
          <div className="h-container">
            <p className="h-eyebrow">Tours</p>
            <h1 className="h-title">Tour not found</h1>
            <p className="h-lead">This tour may no longer be available.</p>
            <Link href="/tours" className="h-btn h-btn--primary" style={{ marginTop: 24 }}>
              See all tours
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const whatsappHref = toWhatsAppHref(content.contactActions.whatsapp, `Hello Archipelago, I would like to book the "${tour.title}" tour.`);
  const others = tours.filter((item) => item.id !== tour.id).slice(0, 4);
  const facts = [
    tour.duration ? { icon: <FaClock size={16} />, value: tour.duration, label: "Duration" } : null,
    tour.groupSize ? { icon: <FaUsers size={17} />, value: tour.groupSize, label: "Group size" } : null,
    tour.meetingPoint ? { icon: <FaMapMarkerAlt size={16} />, value: tour.meetingPoint, label: "Meeting point" } : null,
  ].filter((fact): fact is { icon: React.ReactElement; value: string; label: string } => fact !== null);

  return (
    <>
      <Navbar forceWhite />
      <main className="pd">
        <div className="h-container h-container--wide">
          <nav className="pd-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/tours">Tours</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{tour.title}</span>
          </nav>

          <header className="pd-head">
            <div className="pd-head__main">
              {tour.category ? (
                <div className="pd-badges">
                  <span className="pd-badge pd-badge--gold">{tour.category}</span>
                </div>
              ) : null}
              <h1 className="pd-title">{tour.title}</h1>
              {tour.summary ? <p className="td-summary">{tour.summary}</p> : null}
            </div>
            <div className="pd-head__side">
              <p className="pd-price">
                {tour.price || "Price on request"}
                {tour.price && tour.priceNote ? <small className="td-price-note"> {tour.priceNote}</small> : null}
              </p>
            </div>
          </header>

          <PropertyGallery images={tour.images} title={tour.title} />

          <div className="pd-layout">
            <div className="pd-main">
              {facts.length > 0 ? (
                <ul className="pd-facts">
                  {facts.map((fact) => (
                    <li key={fact.label}>
                      <span className="pd-facts__icon" aria-hidden="true">
                        {fact.icon}
                      </span>
                      <span>
                        <strong>{fact.value}</strong>
                        <small>{fact.label}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {tour.description ? (
                <section className="pd-block">
                  <h2>About this tour</h2>
                  <div className="rich-content pd-description" dangerouslySetInnerHTML={{ __html: sanitizeRichText(tour.description) }} />
                </section>
              ) : null}

              {tour.itinerary.some((stop) => stop.title.trim()) ? (
                <section className="pd-block">
                  <h2>Itinerary</h2>
                  <ol className="td-itinerary">
                    {tour.itinerary
                      .filter((stop) => stop.title.trim())
                      .map((stop) => (
                        <li key={stop.id}>
                          <strong>{stop.title}</strong>
                          {stop.text ? <p>{stop.text}</p> : null}
                        </li>
                      ))}
                  </ol>
                </section>
              ) : null}

              {tour.included.length > 0 || tour.excluded.length > 0 ? (
                <section className="pd-block">
                  <h2>What&apos;s included</h2>
                  <div className="td-incl">
                    {tour.included.length > 0 ? (
                      <ul className="td-list td-list--yes">
                        {tour.included.map((item) => (
                          <li key={item}>
                            <FaCheck size={11} aria-hidden="true" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {tour.excluded.length > 0 ? (
                      <ul className="td-list td-list--no">
                        {tour.excluded.map((item) => (
                          <li key={item}>
                            <FaTimes size={11} aria-hidden="true" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </section>
              ) : null}

              <FaqSection faqs={tour.faqs} title="Questions about this tour" />
            </div>

            <aside className="pd-side" id="book">
              <div className="pd-agent">
                <p className="pd-agent__price">
                  {tour.price ? (
                    <>
                      <small className="td-from">From</small> {tour.price}
                    </>
                  ) : (
                    "Price on request"
                  )}
                </p>
                {tour.priceNote ? <p className="pd-agent__status">{tour.priceNote}</p> : null}
                <h2 className="td-book-title">Book this tour</h2>
                <TourBookingForm tourId={tour.id} tourTitle={tour.title} whatsappHref={whatsappHref} />
              </div>
            </aside>
          </div>
        </div>

        {others.length > 0 ? (
          <section className="h-section h-section--sand pd-similar">
            <div className="h-container h-container--wide">
              <div className="h-head h-head--split">
                <div>
                  <p className="h-eyebrow">More experiences</p>
                  <h2 className="h-title">Other tours</h2>
                </div>
                <Link href="/tours" className="h-btn h-btn--outline h-btn--sm">
                  All tours
                </Link>
              </div>
              <div className={others.length === 1 ? "pc-grid pc-grid--single" : "h-slider"}>
                {others.map((item) => (
                  <TourCard key={item.id} tour={item} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <div className="pd-mobilebar">
          <div>
            <small>From</small>
            <strong>{tour.price || "On request"}</strong>
          </div>
          <a href={whatsappHref} target="_blank" rel="noreferrer" className="pd-mobilebar__btn" aria-label="Book on WhatsApp">
            <FaWhatsapp size={18} aria-hidden="true" />
          </a>
          <a href="#book" className="pd-mobilebar__btn pd-mobilebar__btn--wa td-bookbtn">
            Book now
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}
