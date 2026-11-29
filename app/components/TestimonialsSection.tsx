"use client";
import Link from "next/link";
import { useInView } from "../hooks/useInView";
import { useSiteContent } from "../hooks/useSiteContent";
import ExpandableDescription from "./ExpandableDescription";

export default function TestimonialsSection() {
  const { ref, inView } = useInView();
  const content = useSiteContent();
  const testimonials = content.companyTestimonials.slice(0, 3);

  return (
    <section className="h-section">
      <div ref={ref} className="h-container">
        <div className="h-head h-head--split">
          <div>
            <p className="h-eyebrow">{content.homePage.testimonialsBadge}</p>
            <h2 className="h-title">{content.homePage.testimonialsTitle}</h2>
            <p className="h-lead">{content.homePage.testimonialsDescription}</p>
          </div>
          <Link href="/company#testimonials" className="h-btn h-btn--outline h-btn--sm">
            See all reviews
          </Link>
        </div>

        <div className="h-cards">
          {testimonials.map((t, i) => (
            <figure
              key={t.id}
              className={`h-quote h-reveal${inView ? " is-visible" : ""}`}
              style={{ margin: 0, transitionDelay: `${i * 0.12}s` }}
            >
              <span className="h-quote__mark" aria-hidden="true">&ldquo;</span>
              <div className="h-quote__stars" aria-label={`${t.stars} out of 5 stars`}>
                {"★".repeat(Math.max(1, Math.min(5, t.stars)))}
              </div>
              <blockquote className="h-quote__text" style={{ margin: 0 }}>
                <ExpandableDescription
                  description={t.text}
                  maxLength={180}
                  color="#3f4452"
                  fontSize="15px"
                  marginBottom="0"
                  lineHeight={1.75}
                />
              </blockquote>
              <figcaption className="h-quote__author">
                <span className="h-avatar" aria-hidden="true">
                  {t.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <p className="h-quote__name">{t.name}</p>
                  <p className="h-quote__role">{t.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
        {testimonials.length > 1 ? <p className="h-swipe-hint">Swipe to see more →</p> : null}
      </div>
    </section>
  );
}
