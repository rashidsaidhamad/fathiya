import Link from "next/link";
import { FaClock, FaMapMarkerAlt } from "react-icons/fa";
import type { TourItem } from "../../lib/tours";

type TourCardProps = {
  tour: TourItem;
  className?: string;
  style?: React.CSSProperties;
};

export default function TourCard({ tour, className = "", style }: TourCardProps) {
  const image = tour.images[0];
  return (
    <Link href={`/tours/${tour.slug}`} className={`tc ${className}`.trim()} style={style}>
      <div className="tc__media">
        <span className="tc__fallback" aria-hidden="true">Zanzibar</span>
        {image ? <div className="tc__img" style={{ backgroundImage: `url('${image.replace(/'/g, "%27")}')` }} aria-hidden="true" /> : null}
        {tour.category ? <span className="tc__chip">{tour.category}</span> : null}
        {tour.duration ? (
          <span className="tc__duration">
            <FaClock size={11} aria-hidden="true" /> {tour.duration}
          </span>
        ) : null}
      </div>
      <div className="tc__body">
        <h3 className="tc__title">{tour.title}</h3>
        {tour.summary ? <p className="tc__summary">{tour.summary}</p> : null}
        {tour.meetingPoint ? (
          <p className="tc__meta">
            <FaMapMarkerAlt size={11} aria-hidden="true" /> {tour.meetingPoint}
          </p>
        ) : null}
        <div className="tc__foot">
          <span className="tc__price">
            {tour.price ? (
              <>
                <small>From</small>
                <strong>{tour.price}</strong>
                {tour.priceNote ? <small>{tour.priceNote}</small> : null}
              </>
            ) : (
              <strong>Price on request</strong>
            )}
          </span>
          <span className="tc__cta">
            View tour <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
