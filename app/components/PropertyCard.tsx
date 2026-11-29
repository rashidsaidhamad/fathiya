"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FaBath, FaBed, FaCalendarAlt, FaCamera, FaChevronLeft, FaChevronRight, FaHeart, FaMapMarkerAlt, FaPlay, FaRegHeart, FaRulerCombined, FaWhatsapp } from "react-icons/fa";
import type { PropertyItem } from "../../lib/siteContent";
import { useFavorites } from "../hooks/useFavorites";
import { isLandListing, propertyGallery as galleryOf } from "../../lib/propertyUtils";
import { toWhatsAppHref } from "../../lib/contactLinks";

type PropertyCardProps = {
  property: PropertyItem;
  layout?: "grid" | "list";
  className?: string;
  style?: React.CSSProperties;
};

export default function PropertyCard({ property, layout = "grid", className = "", style }: PropertyCardProps) {
  const images = galleryOf(property);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const href = `/properties/${property.id}`;
  const land = isLandListing(property);
  const hasVideo = Boolean(property.videoUrl?.trim());
  const isActive = !property.active || property.active.toLowerCase() === "active";
  const agentName = property.agentFullName?.trim() || "Archipelago Agent";
  const whatsapp = property.contactWhatsapp?.trim();
  const current = images[index % Math.max(images.length, 1)];
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(property.id);

  function step(direction: 1 | -1, event?: React.MouseEvent) {
    event?.preventDefault();
    event?.stopPropagation();
    if (images.length <= 1) return;
    setIndex((value) => (value + direction + images.length) % images.length);
  }

  return (
    <article className={`pc pc--${layout}${isActive ? "" : " pc--inactive"} ${className}`.trim()} style={style}>
      <div
        className="pc__media"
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
        {current ? (
          <div className="pc__img" style={{ backgroundImage: `url('${current.replace(/'/g, "%27")}')` }} role="img" aria-label={property.title} />
        ) : (
          <div className="pc__img pc__img--empty" aria-hidden="true">
            Archipelago
          </div>
        )}
        <div className="pc__shade" aria-hidden="true" />

        <div className="pc__badges">
          {property.status ? <span className="pc__badge pc__badge--status">{property.status}</span> : null}
          {!isActive ? <span className="pc__badge pc__badge--muted">{property.active}</span> : null}
        </div>
        <div className="pc__badges pc__badges--right">
          {hasVideo ? (
            <span className="pc__badge pc__badge--glass" title="Has a video tour">
              <FaPlay size={9} aria-hidden="true" /> Video
            </span>
          ) : null}
          {images.length > 1 ? (
            <span className="pc__badge pc__badge--glass" title={`${images.length} photos`}>
              <FaCamera size={11} aria-hidden="true" /> {images.length}
            </span>
          ) : null}
          <button
            type="button"
            className={`pc__like${liked ? " is-liked" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite(property.id);
            }}
            aria-pressed={liked}
            aria-label={liked ? `Remove ${property.title} from saved` : `Save ${property.title}`}
            title={liked ? "Saved" : "Save"}
          >
            {liked ? <FaHeart size={15} aria-hidden="true" /> : <FaRegHeart size={15} aria-hidden="true" />}
          </button>
        </div>

        {images.length > 1 ? (
          <>
            <button type="button" className="pc__arrow pc__arrow--prev" onClick={(e) => step(-1, e)} aria-label="Previous photo">
              <FaChevronLeft size={12} aria-hidden="true" />
            </button>
            <button type="button" className="pc__arrow pc__arrow--next" onClick={(e) => step(1, e)} aria-label="Next photo">
              <FaChevronRight size={12} aria-hidden="true" />
            </button>
            <div className="pc__dots" aria-hidden="true">
              {images.slice(0, 6).map((_, dot) => (
                <span key={dot} className={dot === Math.min(index, 5) ? "is-active" : undefined} />
              ))}
            </div>
          </>
        ) : null}

        <p className="pc__price">{property.price}</p>
      </div>

      <div className="pc__body">
        <p className="pc__location">
          <FaMapMarkerAlt size={12} aria-hidden="true" />
          <span>{property.location}</span>
        </p>
        <h3 className="pc__title">
          <Link href={href} className="pc__link" title={property.title}>
            {property.title}
          </Link>
        </h3>

        <ul className="pc__specs">
          {!land ? (
            <>
              <li>
                <FaBed size={15} aria-hidden="true" />
                <strong>{property.beds}</strong> {property.beds === 1 ? "Bed" : "Beds"}
              </li>
              <li>
                <FaBath size={13} aria-hidden="true" />
                <strong>{property.baths}</strong> {property.baths === 1 ? "Bath" : "Baths"}
              </li>
            </>
          ) : null}
          <li>
            <FaRulerCombined size={13} aria-hidden="true" />
            <strong>{property.size.toLocaleString()}</strong> m²
          </li>
          {!land && property.year ? (
            <li className="pc__spec--year">
              <FaCalendarAlt size={12} aria-hidden="true" />
              <strong>{property.year}</strong>
            </li>
          ) : null}
        </ul>

        <div className="pc__footer">
          <div className="pc__agent">
            {property.agentImage?.trim() ? (
              <span className="pc__agent-photo" style={{ backgroundImage: `url('${property.agentImage.replace(/'/g, "%27")}')` }} aria-hidden="true" />
            ) : (
              <span className="pc__agent-photo pc__agent-photo--initial" aria-hidden="true">
                {agentName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="pc__agent-name">{agentName}</span>
          </div>
          <div className="pc__actions">
            {whatsapp ? (
              <a
                className="pc__icon-btn pc__icon-btn--wa"
                href={toWhatsAppHref(whatsapp, `Hello ${agentName}, I am interested in "${property.title}" (${property.location}).`)}
                target="_blank"
                rel="noreferrer"
                aria-label={`Ask about ${property.title} on WhatsApp`}
                title="Ask on WhatsApp"
              >
                <FaWhatsapp size={17} aria-hidden="true" />
              </a>
            ) : null}
            <span className="pc__cta" aria-hidden="true">
              View details <span>→</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
