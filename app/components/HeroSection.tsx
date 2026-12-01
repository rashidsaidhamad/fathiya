"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteContent } from "../hooks/useSiteContent";
import { defaultSiteContent } from "../../lib/siteContent";
import HeroSlideshow from "./HeroSlideshow";
import { visibleTours } from "../../lib/tours";

type SlideView = {
  image: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

const ANY = "";

function inferType(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes("villa")) return "Villa";
  if (text.includes("apartment") || text.includes("flat")) return "Apartment";
  if (text.includes("land") || text.includes("plot")) return "Land";
  if (text.includes("house") || text.includes("home")) return "House";
  return "Property";
}

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values.filter((value) => value?.trim()))).sort();
}

export default function HeroSection() {
  const router = useRouter();
  const content = useSiteContent();
  const [location, setLocation] = useState(ANY);
  const [type, setType] = useState(ANY);
  const [category, setCategory] = useState(ANY);
  const [active, setActive] = useState(ANY);

  const [slideIndex, setSlideIndex] = useState(0);

  // Wait for saved content so the default image does not flash before the real one.
  const loaded = content !== defaultSiteContent;
  const home = content.homePage;
  const mainSlide: SlideView = {
    image: home.heroBackgroundImage?.trim() ?? "",
    eyebrow: home.heroEyebrow,
    titleLine1: home.heroTitleLine1,
    titleLine2: home.heroTitleLine2,
    subtitle: home.heroSubtitle ?? "",
    primary: { label: "Browse properties", href: "/properties" },
    secondary: { label: "Talk to an agent", href: "/contact" },
  };
  // Custom slides fall back to the main hero text when their own text is empty.
  const customSlides: SlideView[] = (home.heroSlides ?? []).map((slide) => {
    const hasText = Boolean(slide.titleLine1.trim() || slide.titleLine2.trim());
    return {
      image: slide.image,
      eyebrow: hasText ? slide.eyebrow : mainSlide.eyebrow,
      titleLine1: hasText ? slide.titleLine1 : mainSlide.titleLine1,
      titleLine2: hasText ? slide.titleLine2 : mainSlide.titleLine2,
      subtitle: hasText ? slide.subtitle : mainSlide.subtitle,
      primary: slide.buttonLabel.trim() && slide.buttonLink ? { label: slide.buttonLabel, href: slide.buttonLink } : mainSlide.primary,
      secondary: mainSlide.secondary,
    };
  });
  // One automatic slide promoting the Tours page, shown once at least one tour is published.
  const publishedTours = visibleTours(content.tours);
  const tourSlideImage = content.toursHeroImages?.[0] || publishedTours.find((tour) => tour.images[0])?.images[0] || "";
  const cheapestTour = publishedTours
    .map((tour) => ({ tour, amount: Number(tour.price.replace(/[^\d.]/g, "")) }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => a.amount - b.amount)[0]?.tour;
  const tourSlides: SlideView[] =
    home.heroIncludeTours === false || publishedTours.length === 0 || !tourSlideImage
      ? []
      : [
          {
            image: tourSlideImage,
            eyebrow: "Discover Zanzibar",
            titleLine1: "Unforgettable",
            titleLine2: "Island Tours",
            subtitle: `Stone Town, spice farms, dhow cruises and turquoise sandbanks, guided by our local team.${
              cheapestTour ? ` Tours from ${cheapestTour.price}${cheapestTour.priceNote ? ` ${cheapestTour.priceNote}` : ""}.` : ""
            }`,
            primary: { label: "Explore tours", href: "/tours" },
            secondary: { label: "Talk to an agent", href: "/contact" },
          },
        ];
  const slides = loaded ? [mainSlide, ...customSlides, ...tourSlides].filter((slide) => slide.image) : [];
  const shown = slides[slideIndex] ?? mainSlide;

  const locations = useMemo(() => uniqueSorted(content.properties.map((p) => p.location)), [content.properties]);
  const categories = useMemo(() => uniqueSorted(content.properties.map((p) => p.status)), [content.properties]);
  const activeStates = useMemo(() => uniqueSorted(content.properties.map((p) => p.active)), [content.properties]);
  const types = useMemo(
    () => uniqueSorted(content.properties.map((p) => inferType(p.title, p.description))),
    [content.properties],
  );

  function runSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (location) query.set("location", location);
    if (type) query.set("type", type);
    if (category) query.set("category", category);
    if (active) query.set("active", active);
    const suffix = query.toString();
    router.push(suffix ? `/properties?${suffix}` : "/properties");
  }

  const fields = [
    { id: "hero-location", label: "Location", value: location, set: setLocation, placeholder: "Anywhere in Zanzibar", options: locations },
    { id: "hero-type", label: "Type", value: type, set: setType, placeholder: "Any type", options: types },
    { id: "hero-category", label: "Buy or rent", value: category, set: setCategory, placeholder: "Sale or rent", options: categories },
    { id: "hero-status", label: "Status", value: active, set: setActive, placeholder: "Any status", options: activeStates },
  ];

  return (
    <section className="h-hero">
      <HeroSlideshow images={slides.map((slide) => slide.image)} layerClassName="h-hero__bg" onActiveChange={setSlideIndex} />
      <div className="h-hero__shade" aria-hidden="true" />

      <div className="h-container h-hero__inner">
        <div className="h-hero__copy" key={slideIndex} aria-live="polite">
          {shown.eyebrow ? (
            <p className="h-hero__eyebrow">
              <span aria-hidden="true" />
              {shown.eyebrow}
            </p>
          ) : null}
          <h1 className="h-hero__title">
            {shown.titleLine1}
            {shown.titleLine2 ? (
              <>
                <br />
                <em>{shown.titleLine2}</em>
              </>
            ) : null}
          </h1>
          {shown.subtitle?.trim() ? <p className="h-hero__sub">{shown.subtitle}</p> : null}
          <div className="h-hero__ctas">
            <Link href={shown.primary.href} className="h-btn h-btn--primary">
              {shown.primary.label}
            </Link>
            <Link href={shown.secondary.href} className="h-btn h-btn--light">
              {shown.secondary.label}
            </Link>
          </div>
        </div>

        <form className="h-search animate-fade-up delay-500" onSubmit={runSearch} role="search" aria-label="Search properties">
          {fields.map((field) => (
            <label key={field.id} className="h-search__field" htmlFor={field.id}>
              <span className="h-search__label">{field.label}</span>
              <select id={field.id} value={field.value} onChange={(e) => field.set(e.target.value)}>
                <option value={ANY}>{field.placeholder}</option>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className="h-search__btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Search
          </button>
        </form>

        <a href="#about" className="h-hero__scroll" aria-label="Scroll to about us">
          <span aria-hidden="true" />
          Scroll
        </a>
      </div>
    </section>
  );
}
