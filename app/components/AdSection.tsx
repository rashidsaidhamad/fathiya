"use client";

import { useSiteContent } from "../hooks/useSiteContent";
import { adsForPlacement, isExternalLink } from "../../lib/ads";
import type { AdPlacement } from "../../lib/siteContent";

type AdSectionProps = {
  placement: AdPlacement;
  variant?: "section" | "inline";
};

export default function AdSection({ placement, variant = "section" }: AdSectionProps) {
  const content = useSiteContent();
  const ads = adsForPlacement(content.ads, placement);
  if (ads.length === 0) return null;

  const grid = (
    <div className="ad-grid">
      {ads.map((ad) => {
        const external = isExternalLink(ad.linkUrl);
        const body = (
          <>
            {ad.image ? <div className="ad-card-image" style={{ backgroundImage: `url('${ad.image.replace(/'/g, "%27")}')` }} /> : null}
            <div className="ad-card-body">
              <span className="ad-card-label">Sponsored</span>
              {ad.title ? <h3>{ad.title}</h3> : null}
              {ad.text ? <p>{ad.text}</p> : null}
              {ad.linkUrl ? <span className="ad-card-button">{ad.buttonLabel.trim() || "Learn more"}</span> : null}
            </div>
          </>
        );

        return ad.linkUrl ? (
          <a
            key={ad.id}
            className="ad-card"
            href={ad.linkUrl}
            target={external ? "_blank" : undefined}
            rel={external ? "sponsored noopener noreferrer" : undefined}
          >
            {body}
          </a>
        ) : (
          <div key={ad.id} className="ad-card">
            {body}
          </div>
        );
      })}
    </div>
  );

  if (variant === "inline") {
    return <aside aria-label="Sponsored" className="ad-inline">{grid}</aside>;
  }

  return (
    <aside aria-label="Sponsored" className="ad-section">
      <div className="ad-section-inner">{grid}</div>
    </aside>
  );
}
