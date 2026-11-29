"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FaArrowLeft, FaFacebookF, FaLink, FaWhatsapp } from "react-icons/fa";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import FaqSection from "../../components/FaqSection";
import AdSection from "../../components/AdSection";
import BlogCard, { readingMinutes } from "../../components/BlogCard";
import { useSiteContent } from "../../hooks/useSiteContent";
import { defaultSiteContent } from "../../../lib/siteContent";
import { toRichHtml } from "../../../lib/richText";

const subscribeNever = () => () => {};

export default function BlogPostPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const content = useSiteContent();
  const loaded = content !== defaultSiteContent;
  const post = content.articles.find((item) => item.slug === slug);
  const pageUrl = useSyncExternalStore(subscribeNever, () => window.location.href, () => "");
  const [copied, setCopied] = useState(false);
  const [failedImage, setFailedImage] = useState("");

  if (!post) {
    return (
      <>
        <Navbar forceWhite />
        <main className="bp-missing">
          {loaded ? (
            <div className="h-container">
              <p className="h-eyebrow">Blog</p>
              <h1 className="h-title">Article not found</h1>
              <p className="h-lead">This article may have been moved or removed.</p>
              <Link href="/blog" className="h-btn h-btn--primary" style={{ marginTop: 24 }}>
                Back to the blog
              </Link>
            </div>
          ) : (
            <div className="h-container bp-skeleton" aria-busy="true" aria-label="Loading article">
              <span />
              <span />
              <span />
            </div>
          )}
        </main>
        <Footer />
      </>
    );
  }

  const others = content.articles.filter((item) => item.slug !== slug).slice(0, 3);
  const shareText = encodeURIComponent(`${post.title} ${pageUrl}`);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl || window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Navbar forceWhite />
      <main className="bp">
        <header className="bp-head h-container">
          <nav className="bp-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/blog">Blog</Link>
          </nav>
          <div className="bp-meta">
            {post.date ? <span>{post.date}</span> : null}
            <span aria-hidden="true">•</span>
            <span>{readingMinutes(post)} min read</span>
          </div>
          <h1 className="bp-title">{post.title}</h1>
          {post.excerpt ? <p className="bp-excerpt">{post.excerpt}</p> : null}
        </header>

        <div className="h-container">
          <div className="bp-cover">
            <span className="h-post__fallback" aria-hidden="true">Archipelago</span>
            {post.image && post.image !== failedImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.image} alt="" onError={() => setFailedImage(post.image)} />
            ) : null}
          </div>
        </div>

        <div className="bp-layout h-container">
          <aside className="bp-share" aria-label="Share this article">
            <span>Share</span>
            <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noreferrer" aria-label="Share on WhatsApp">
              <FaWhatsapp size={16} aria-hidden="true" />
            </a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noreferrer" aria-label="Share on Facebook">
              <FaFacebookF size={14} aria-hidden="true" />
            </a>
            <button type="button" onClick={copyLink} aria-label="Copy link">
              <FaLink size={13} aria-hidden="true" />
            </button>
            {copied ? <em role="status">Copied!</em> : null}
          </aside>

          <article className="bp-body">
            <div className="rich-content bp-content" dangerouslySetInnerHTML={{ __html: toRichHtml(post.content) }} />

            {(post.faqs ?? []).some((faq) => faq.question.trim()) ? (
              <div className="bp-faq">
                <FaqSection faqs={post.faqs} />
              </div>
            ) : null}

            <AdSection placement="blog" variant="inline" />

            <div className="bp-cta">
              <div>
                <strong>Thinking about buying or investing in Zanzibar?</strong>
                <span>Our team can guide you through every step.</span>
              </div>
              <Link href="/contact" className="h-btn h-btn--primary h-btn--sm">
                Talk to an agent
              </Link>
            </div>

            <Link href="/blog" className="bp-back">
              <FaArrowLeft size={12} aria-hidden="true" /> Back to all articles
            </Link>
          </article>
        </div>

        {others.length > 0 ? (
          <section className="h-section h-section--sand bp-more">
            <div className="h-container">
              <div className="h-head h-head--split">
                <div>
                  <p className="h-eyebrow">Keep reading</p>
                  <h2 className="h-title">More articles</h2>
                </div>
                <Link href="/blog" className="h-btn h-btn--outline h-btn--sm">
                  All articles
                </Link>
              </div>
              <div className="h-cards">
                {others.map((article) => (
                  <BlogCard key={article.id ?? article.slug} article={article} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <Footer />
    </>
  );
}
