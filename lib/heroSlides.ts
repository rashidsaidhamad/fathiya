export type HeroSlide = {
  id: number;
  image: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  buttonLabel: string;
  buttonLink: string;
};

const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

// Older data stored slides as plain image URLs; those become image-only slides.
export function normalizeHeroSlides(value: unknown): HeroSlide[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index): HeroSlide | null => {
      if (typeof item === "string") {
        return item.trim() ? { id: index + 1, image: item.trim(), eyebrow: "", titleLine1: "", titleLine2: "", subtitle: "", buttonLabel: "", buttonLink: "" } : null;
      }
      if (!item || typeof item !== "object") return null;
      const slide = item as Partial<HeroSlide>;
      const link = str(slide.buttonLink, 300).trim();
      return {
        id: typeof slide.id === "number" ? slide.id : index + 1,
        image: str(slide.image, 600).trim(),
        eyebrow: str(slide.eyebrow, 80),
        titleLine1: str(slide.titleLine1, 80),
        titleLine2: str(slide.titleLine2, 80),
        subtitle: str(slide.subtitle, 300),
        buttonLabel: str(slide.buttonLabel, 40),
        // Only site paths and web links, never javascript: or similar.
        buttonLink: /^\/(?!\/)/.test(link) || /^https?:\/\//i.test(link) ? link : "",
      };
    })
    .filter((slide): slide is HeroSlide => slide !== null && Boolean(slide.image))
    .slice(0, 20);
}
