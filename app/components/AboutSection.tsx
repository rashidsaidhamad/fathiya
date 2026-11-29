"use client";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { useInView } from "../hooks/useInView";
import { useSiteContent } from "../hooks/useSiteContent";
import { toWhatsAppHref } from "../../lib/contactLinks";

const rentImage = "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&q=80";
const saleImage = "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&q=80";

export default function AboutSection() {
  const { ref, inView } = useInView();
  const content = useSiteContent();
  const home = content.homePage;

  return (
    <section id="about" className="h-section" style={{ scrollMarginTop: 70 }}>
      <div ref={ref} className="h-container h-about__grid">
        <div className={`h-about__media h-reveal${inView ? " is-visible" : ""}`}>
          <div className="h-about__img" style={{ backgroundImage: `url('${rentImage}')` }}>
            <span className="h-about__chip">For Rent</span>
          </div>
          <div className="h-about__img h-about__img--offset" style={{ backgroundImage: `url('${saleImage}')` }}>
            <span className="h-about__chip">For Sale</span>
          </div>
        </div>

        <div className={`h-about__copy h-reveal${inView ? " is-visible" : ""}`} style={{ transitionDelay: "0.12s" }}>
          <p className="h-eyebrow">{home.aboutBadge}</p>
          <h2 className="h-title">
            {home.aboutTitleLine1}
            <br />
            {home.aboutTitleLine2}
          </h2>
          {[home.aboutIntroLine1, home.aboutIntroLine2, home.aboutIntroLine3]
            .filter((line) => line?.trim())
            .map((line) => (
              <p key={line} className="h-about__text">
                {line}
              </p>
            ))}
          {home.aboutChecklist.length > 0 ? (
            <ul className="h-checklist">
              {home.aboutChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          <div className="h-actions">
            <Link href="/company" className="h-btn h-btn--primary">
              About us
            </Link>
            <a
              href={toWhatsAppHref(content.contactActions.whatsapp, content.contactActions.whatsappMessage)}
              target="_blank"
              rel="noreferrer"
              className="h-btn h-btn--outline"
            >
              <FaWhatsapp size={18} aria-hidden="true" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
