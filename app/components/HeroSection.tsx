"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteContent } from "../hooks/useSiteContent";
import { defaultSiteContent } from "../../lib/siteContent";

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

  // Wait for saved content so the default image does not flash before the real one.
  const loaded = content !== defaultSiteContent;
  const heroImage = loaded ? content.homePage.heroBackgroundImage?.trim() ?? "" : "";
  const heroBackground = heroImage ? `url("${heroImage.replace(/"/g, '\\"')}")` : "none";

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
      <div className="h-hero__bg" style={{ backgroundImage: heroBackground }} aria-hidden="true" />
      <div className="h-hero__shade" aria-hidden="true" />

      <div className="h-container h-hero__inner">
        <p className="h-hero__eyebrow animate-fade-in">
          <span aria-hidden="true" />
          {content.homePage.heroEyebrow}
        </p>
        <h1 className="h-hero__title animate-fade-up delay-200">
          {content.homePage.heroTitleLine1}
          <br />
          <em>{content.homePage.heroTitleLine2}</em>
        </h1>
        {content.homePage.heroSubtitle?.trim() ? (
          <p className="h-hero__sub animate-fade-up delay-300">{content.homePage.heroSubtitle}</p>
        ) : null}
        <div className="h-hero__ctas animate-fade-up delay-400">
          <Link href="/properties" className="h-btn h-btn--primary">
            Browse properties
          </Link>
          <Link href="/contact" className="h-btn h-btn--light">
            Talk to an agent
          </Link>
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
