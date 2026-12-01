"use client";

import type { HeroSlide } from "../../lib/heroSlides";
import type { TourItem } from "../../lib/tours";

type HeroSlidesEditorProps = {
  slides: HeroSlide[];
  onChange: (slides: HeroSlide[]) => void;
  tours: TourItem[];
  includeTours: boolean;
  onIncludeToursChange: (value: boolean) => void;
  onUploadImage: (files: FileList, done: (url: string) => void) => void;
};

const inputStyle = { border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px 10px", fontSize: "13px", width: "100%" } as const;
const labelStyle = { display: "grid", gap: "4px", fontSize: "12px", color: "#4b5563", fontWeight: 600 } as const;
const smallButton = { border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", padding: "5px 9px", cursor: "pointer", fontSize: "12px" } as const;

const emptySlide = (id: number): HeroSlide => ({ id, image: "", eyebrow: "", titleLine1: "", titleLine2: "", subtitle: "", buttonLabel: "", buttonLink: "" });

// Admin editor for the home hero slideshow: each slide has its own photo, text and button.
export default function HeroSlidesEditor({ slides, onChange, tours, includeTours, onIncludeToursChange, onUploadImage }: HeroSlidesEditorProps) {
  const nextId = () => Math.max(0, ...slides.map((slide) => slide.id)) + 1;
  const publishedTours = tours.filter((tour) => tour.enabled && tour.title.trim());

  function update(id: number, patch: Partial<HeroSlide>) {
    onChange(slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function addFromTour(tourId: number) {
    const tour = tours.find((item) => item.id === tourId);
    if (!tour) return;
    onChange([
      ...slides,
      {
        id: nextId(),
        image: tour.images[0] ?? "",
        eyebrow: tour.price ? `Zanzibar tours · from ${tour.price}` : "Zanzibar tours",
        titleLine1: tour.title,
        titleLine2: tour.duration || "Book your experience",
        subtitle: tour.summary,
        buttonLabel: "View tour",
        buttonLink: `/tours/${tour.slug}`,
      },
    ]);
  }

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#fff", display: "grid", gap: "12px" }}>
      <div>
        <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Slideshow slides</p>
        <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#6b7280", lineHeight: 1.5 }}>
          The hero above is slide 1. Each slide below has its own photo, text and button, and the slideshow changes every 6 seconds. Leave a slide&apos;s title empty to reuse the main hero text with a different photo.
        </p>
      </div>

      <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "13px", fontWeight: 600, color: "#374151", cursor: "pointer" }}>
        <input type="checkbox" checked={includeTours} onChange={(e) => onIncludeToursChange(e.target.checked)} style={{ width: "17px", height: "17px", accentColor: "#b7844c", marginTop: "1px" }} />
        <span>
          Add a Tours slide automatically
          <span style={{ display: "block", fontSize: "12px", color: "#6b7280", fontWeight: 400 }}>
            Adds one slide, &quot;Unforgettable Island Tours&quot;, with an Explore tours button and your lowest tour price. It uses the first Tours page header photo (or a tour photo) and appears once at least one tour is published. {publishedTours.length} published {publishedTours.length === 1 ? "tour" : "tours"} now.
          </span>
        </span>
      </label>

      {slides.map((slide, index) => (
        <div key={slide.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gridTemplateColumns: "180px minmax(0, 1fr)", gap: "12px" }}>
          <div style={{ display: "grid", gap: "6px", alignContent: "start" }}>
            <div style={{ height: "110px", borderRadius: "8px", border: "1px solid #e5e7eb", backgroundColor: "#111827", backgroundImage: slide.image ? `url('${slide.image}')` : "none", backgroundSize: "cover", backgroundPosition: "center" }} />
            <input
              type="file"
              accept="image/*"
              aria-label={`Upload photo for slide ${index + 2}`}
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) onUploadImage(e.target.files, (url) => update(slide.id, { image: url }));
                e.target.value = "";
              }}
              style={{ fontSize: "11px", maxWidth: "180px" }}
            />
            <div style={{ display: "flex", gap: "4px" }}>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} style={smallButton} aria-label="Move slide earlier">
                ↑
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === slides.length - 1} style={smallButton} aria-label="Move slide later">
                ↓
              </button>
              <button
                type="button"
                onClick={() => onChange(slides.filter((item) => item.id !== slide.id))}
                style={{ ...smallButton, border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c" }}
              >
                Delete
              </button>
            </div>
          </div>
          <div style={{ display: "grid", gap: "8px" }}>
            <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: "#6b7280" }}>Slide {index + 2}</p>
            <label style={labelStyle}>
              Photo link
              <input value={slide.image} onChange={(e) => update(slide.id, { image: e.target.value.trim() })} placeholder="Upload a photo or paste a link" style={inputStyle} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" }}>
              <label style={labelStyle}>
                Small text above title
                <input value={slide.eyebrow} onChange={(e) => update(slide.id, { eyebrow: e.target.value })} placeholder="Discover Zanzibar" style={inputStyle} />
              </label>
              <label style={labelStyle}>
                Title line 1
                <input value={slide.titleLine1} onChange={(e) => update(slide.id, { titleLine1: e.target.value })} placeholder="Unforgettable" style={inputStyle} />
              </label>
              <label style={labelStyle}>
                Title line 2 (gold)
                <input value={slide.titleLine2} onChange={(e) => update(slide.id, { titleLine2: e.target.value })} placeholder="Island Tours" style={inputStyle} />
              </label>
            </div>
            <label style={labelStyle}>
              Subtitle
              <input value={slide.subtitle} onChange={(e) => update(slide.id, { subtitle: e.target.value })} placeholder="Stone Town, spice farms and turquoise sandbanks" style={inputStyle} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" }}>
              <label style={labelStyle}>
                Button text
                <input value={slide.buttonLabel} onChange={(e) => update(slide.id, { buttonLabel: e.target.value })} placeholder="Explore tours" style={inputStyle} />
              </label>
              <label style={labelStyle}>
                Button link
                <input value={slide.buttonLink} onChange={(e) => update(slide.id, { buttonLink: e.target.value.trim() })} placeholder="/tours" style={inputStyle} />
              </label>
            </div>
          </div>
        </div>
      ))}

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={() => onChange([...slides, emptySlide(nextId())])} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "7px 12px", fontWeight: 600, cursor: "pointer" }}>
          Add slide
        </button>
        {publishedTours.length > 0 ? (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) addFromTour(Number(e.target.value));
            }}
            aria-label="Add slide from a tour"
            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "7px 10px", fontSize: "13px", backgroundColor: "#fff" }}
          >
            <option value="">Add slide from a tour…</option>
            {publishedTours.map((tour) => (
              <option key={tour.id} value={tour.id}>
                {tour.title}
              </option>
            ))}
          </select>
        ) : null}
      </div>
    </div>
  );
}
