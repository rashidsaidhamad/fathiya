"use client";
import Link from "next/link";
import { useInView } from "../hooks/useInView";
import { useSiteContent } from "../hooks/useSiteContent";
import BlogCard from "./BlogCard";

export default function BlogSection() {
  const { ref, inView } = useInView();
  const content = useSiteContent();
  const articles = content.articles.slice(0, 3);

  return (
    <section className="h-section h-section--sand">
      <div ref={ref} className="h-container">
        <div className="h-head h-head--split">
          <div>
            <p className="h-eyebrow">{content.homePage.blogBadge}</p>
            <h2 className="h-title">{content.homePage.blogTitle}</h2>
            <p className="h-lead">{content.homePage.blogDescription}</p>
          </div>
          <Link href="/blog" className="h-btn h-btn--outline h-btn--sm">
            All articles
          </Link>
        </div>

        <div className="h-cards">
          {articles.map((a, i) => (
            <BlogCard
              key={a.id ?? i}
              article={a}
              className={`h-reveal${inView ? " is-visible" : ""}`}
              style={{ transitionDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>
        {articles.length > 1 ? <p className="h-swipe-hint">Swipe to see more →</p> : null}
      </div>
    </section>
  );
}
