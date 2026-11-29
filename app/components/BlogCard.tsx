import Link from "next/link";
import type { ArticleItem } from "../../lib/siteContent";

type BlogCardProps = {
  article: ArticleItem;
  featured?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

export function readingMinutes(article: ArticleItem) {
  const words = `${article.content ?? ""}`.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export default function BlogCard({ article, featured = false, className = "", style }: BlogCardProps) {
  return (
    <Link href={`/blog/${article.slug}`} className={`h-post${featured ? " h-post--featured" : ""} ${className}`.trim()} style={style}>
      <div className="h-post__media">
        <span className="h-post__fallback" aria-hidden="true">Archipelago</span>
        {article.image ? (
          <div className="h-post__img" style={{ backgroundImage: `url('${article.image.replace(/'/g, "%27")}')` }} aria-hidden="true" />
        ) : null}
        {featured ? <span className="h-post__flag">Featured</span> : null}
        {article.date ? <span className="h-post__date">{article.date}</span> : null}
      </div>
      <div className="h-post__body">
        <p className="h-post__meta">{readingMinutes(article)} min read</p>
        <h3 className="h-post__title">{article.title}</h3>
        <p className="h-post__excerpt">{article.excerpt}</p>
        <span className="h-post__more">
          Read article <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}
