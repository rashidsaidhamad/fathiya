import Link from "next/link";
import { FaBath, FaBed, FaCalendarAlt, FaCheckCircle, FaMapMarkerAlt, FaPhone, FaRulerCombined, FaWhatsapp } from "react-icons/fa";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import FaqSection from "../../components/FaqSection";
import AdSection from "../../components/AdSection";
import PropertyCard from "../../components/PropertyCard";
import PropertyContactActions from "../../components/PropertyContactActions";
import PropertyGallery from "../../components/PropertyGallery";
import PropertyHeaderActions from "../../components/PropertyHeaderActions";
import { defaultSiteContent } from "../../../lib/siteContent";
import { getSiteContent } from "../../../lib/contentStore";
import { toTelHref, toWhatsAppHref } from "../../../lib/contactLinks";
import { sanitizeRichText } from "../../../lib/sanitizeRichText";
import { isLandListing, propertyGallery } from "../../../lib/propertyUtils";

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const id = Number(idParam);
  const siteContent = await getSiteContent();
  const property = siteContent.properties.find((item) => item.id === id) ?? defaultSiteContent.properties.find((item) => item.id === id) ?? null;

  if (!property) {
    return (
      <>
        <Navbar forceWhite />
        <main className="pd-missing">
          <div className="h-container">
            <p className="h-eyebrow">Properties</p>
            <h1 className="h-title">Property not found</h1>
            <p className="h-lead">This listing may have been sold or removed.</p>
            <Link href="/properties" className="h-btn h-btn--primary" style={{ marginTop: 24 }}>
              Browse all properties
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const gallery = propertyGallery(property);
  const land = isLandListing(property);
  const isActive = !property.active || property.active.toLowerCase() === "active";
  const mapUrl = property.mapUrl?.trim() || `https://maps.google.com/?q=${encodeURIComponent(property.location)}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(property.location)}&z=13&output=embed`;
  const agentFullName = property.agentFullName?.trim() || "Property Agent";
  const agentImage = property.agentImage?.trim() || "";
  const whatsappNumber = property.contactWhatsapp?.trim() || siteContent.contactActions.whatsapp;
  const callNumber = property.contactPhone?.trim() || siteContent.contactActions.phone;
  const whatsappMessage = `Hello ${agentFullName}, I want to know more about ${property.title} (${property.location}).`;
  const similar = siteContent.properties.filter((item) => item.id !== property.id).slice(0, 4);

  const facts = [
    ...(land
      ? []
      : [
          { icon: <FaBed size={18} />, value: property.beds, label: property.beds === 1 ? "Bedroom" : "Bedrooms" },
          { icon: <FaBath size={16} />, value: property.baths, label: property.baths === 1 ? "Bathroom" : "Bathrooms" },
        ]),
    { icon: <FaRulerCombined size={16} />, value: `${property.size.toLocaleString()} m²`, label: land ? "Land area" : "Size" },
    ...(!land && property.year ? [{ icon: <FaCalendarAlt size={15} />, value: property.year, label: "Year built" }] : []),
  ];

  const details: [string, string][] = [
    ["Price", property.price],
    ["Listing", property.status],
    ["Availability", property.active || "Active"],
    [land ? "Land area" : "Size", `${property.size.toLocaleString()} m²`],
    ...(land ? [] : ([["Bedrooms", String(property.beds)], ["Bathrooms", String(property.baths)], ["Year built", String(property.year)]] as [string, string][])),
    ["Location", property.location],
    ["Reference", `#${property.id}`],
  ];

  return (
    <>
      <Navbar forceWhite />
      <main className="pd">
        <div className="h-container h-container--wide">
          <nav className="pd-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/properties">Properties</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{property.title}</span>
          </nav>

          <header className="pd-head">
            <div className="pd-head__main">
              <div className="pd-badges">
                {property.status ? <span className="pd-badge pd-badge--gold">{property.status}</span> : null}
                <span className={`pd-badge${isActive ? " pd-badge--ok" : " pd-badge--muted"}`}>{property.active || "Active"}</span>
              </div>
              <h1 className="pd-title">{property.title}</h1>
              <a className="pd-location" href={mapUrl} target="_blank" rel="noreferrer">
                <FaMapMarkerAlt size={14} aria-hidden="true" />
                {property.location}
              </a>
            </div>
            <div className="pd-head__side">
              <p className="pd-price">{property.price}</p>
              <PropertyHeaderActions propertyId={property.id} title={property.title} />
            </div>
          </header>

          <PropertyGallery images={gallery} title={property.title} videoUrl={property.videoUrl} />

          <div className="pd-layout">
            <div className="pd-main">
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

              <section className="pd-block">
                <h2>About this property</h2>
                <div className="rich-content pd-description" dangerouslySetInnerHTML={{ __html: sanitizeRichText(property.description) }} />
              </section>

              <section className="pd-block">
                <h2>Property details</h2>
                <dl className="pd-details">
                  {details.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="pd-block">
                <div className="pd-block__head">
                  <h2>Location</h2>
                  <a href={mapUrl} target="_blank" rel="noreferrer" className="h-btn h-btn--outline h-btn--sm">
                    Open in Google Maps
                  </a>
                </div>
                <p className="pd-block__lead">
                  <FaMapMarkerAlt size={13} aria-hidden="true" /> {property.location}
                </p>
                <div className="pd-map">
                  <iframe title={`Map of ${property.location}`} src={mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                </div>
              </section>

              <FaqSection faqs={property.faqs} title="Questions about this property" />

              <AdSection placement="property" variant="inline" />
            </div>

            <aside className="pd-side">
              <div className="pd-agent">
                <p className="pd-agent__price">{property.price}</p>
                <p className="pd-agent__status">
                  <FaCheckCircle size={13} aria-hidden="true" /> {property.status}
                </p>
                <div className="pd-agent__person">
                  {agentImage ? (
                    <span className="pd-agent__photo" style={{ backgroundImage: `url('${agentImage.replace(/'/g, "%27")}')` }} aria-hidden="true" />
                  ) : (
                    <span className="pd-agent__photo pd-agent__photo--initial" aria-hidden="true">
                      {agentFullName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span>
                    <strong>{agentFullName}</strong>
                    <small>Property agent</small>
                  </span>
                </div>
                <PropertyContactActions
                  propertyTitle={property.title}
                  propertyLocation={property.location}
                  contactPersonName={agentFullName}
                  contactPersonImage={agentImage}
                  phoneNumbers={[property.contactPhone, property.otherMobilePhone || "+255659741770"].filter(Boolean)}
                  email={property.contactEmail}
                  whatsappNumber={whatsappNumber}
                  whatsappMessage={whatsappMessage}
                />
                <p className="pd-agent__note">Ask about viewings, legal steps or ZIPA approval. We usually reply within a day.</p>
              </div>
            </aside>
          </div>
        </div>

        {similar.length > 0 ? (
          <section className="h-section h-section--sand pd-similar">
            <div className="h-container h-container--wide">
              <div className="h-head h-head--split">
                <div>
                  <p className="h-eyebrow">More listings</p>
                  <h2 className="h-title">You may also like</h2>
                </div>
                <Link href="/properties" className="h-btn h-btn--outline h-btn--sm">
                  View all
                </Link>
              </div>
              <div className={similar.length === 1 ? "pc-grid pc-grid--single" : "h-slider"}>
                {similar.map((item) => (
                  <PropertyCard key={item.id} property={item} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <div className="pd-mobilebar">
          <div>
            <small>Price</small>
            <strong>{property.price}</strong>
          </div>
          <a href={toTelHref(callNumber)} className="pd-mobilebar__btn" aria-label={`Call ${agentFullName}`}>
            <FaPhone size={15} aria-hidden="true" />
          </a>
          <a href={toWhatsAppHref(whatsappNumber, whatsappMessage)} target="_blank" rel="noreferrer" className="pd-mobilebar__btn pd-mobilebar__btn--wa">
            <FaWhatsapp size={18} aria-hidden="true" /> WhatsApp
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}
