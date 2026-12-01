import Link from "next/link";
import HeroSlideshow from "./HeroSlideshow";

type Crumb = { label: string; href?: string };

type PageHeroProps = {
  image: string;
  images?: string[];
  eyebrow?: string;
  title: string;
  lead?: string;
  crumbs: Crumb[];
  children?: React.ReactNode;
};

// Shared photo header used by the inner pages (company, blog, contact).
export default function PageHero({ image, images, eyebrow, title, lead, crumbs, children }: PageHeroProps) {
  return (
    <section className="cp-hero">
      {images && images.filter((item) => item.trim()).length > 0 ? (
        <HeroSlideshow images={images} layerClassName="cp-hero__bg" />
      ) : (
        <div className="cp-hero__bg" style={{ backgroundImage: `url('${image}')` }} aria-hidden="true" />
      )}
      <div className="cp-hero__shade" aria-hidden="true" />
      <div className="h-container cp-hero__inner">
        <nav className="cp-crumbs" aria-label="Breadcrumb">
          {crumbs.map((crumb, i) => (
            <span key={crumb.label} style={{ display: "contents" }}>
              {i > 0 ? <span aria-hidden="true">›</span> : null}
              {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
            </span>
          ))}
        </nav>
        {eyebrow ? <p className="h-eyebrow">{eyebrow}</p> : null}
        <h1 className="cp-hero__title">{title}</h1>
        {lead ? <p className="cp-hero__lead">{lead}</p> : null}
        {children}
      </div>
    </section>
  );
}
