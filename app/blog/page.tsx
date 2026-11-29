"use client";
import { useMemo, useState } from "react";
import { FaSearch } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AdSection from "../components/AdSection";
import PageHero from "../components/PageHero";
import BlogCard from "../components/BlogCard";
import { useSiteContent } from "../hooks/useSiteContent";

const heroImage = "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1800&q=80";

export default function BlogPage() {
  const content = useSiteContent();
  const [query, setQuery] = useState("");
  const articles = content.articles;

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return articles;
    return articles.filter((a) => `${a.title} ${a.excerpt}`.toLowerCase().includes(term));
  }, [articles, query]);

  const searching = query.trim().length > 0;
  const featured = !searching ? results[0] : undefined;
  const rest = featured ? results.slice(1) : results;

  return (
    <>
      <Navbar forceWhite />
      <PageHero
        image={heroImage}
        eyebrow={content.homePage.blogBadge || "Our blog"}
        title="Insights & guides"
        lead={content.homePage.blogDescription}
        crumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]}
      />

      <section className="h-section bl">
        <div className="h-container">
          <div className="bl-toolbar">
            <p className="bl-count">
              {searching ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${query.trim()}”` : `${articles.length} ${articles.length === 1 ? "article" : "articles"}`}
            </p>
            <label className="bl-search">
              <FaSearch size={14} aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search articles" aria-label="Search articles" />
            </label>
          </div>

          {featured ? <BlogCard article={featured} featured className="bl-featured" /> : null}

          {rest.length > 0 ? (
            <div className="bl-grid">
              {rest.map((article) => (
                <BlogCard key={article.id ?? article.slug} article={article} />
              ))}
            </div>
          ) : null}

          {results.length === 0 ? (
            <div className="bl-empty">
              <p>No articles match “{query.trim()}”.</p>
              <button type="button" className="h-btn h-btn--outline h-btn--sm" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          ) : null}

          <AdSection placement="blog" variant="inline" />
        </div>
      </section>
      <Footer />
    </>
  );
}
