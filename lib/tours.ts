import { normalizeFaqs } from "./richText";
import type { FaqItem } from "./siteContent";

export type TourStop = { id: number; title: string; text: string };

export type TourItem = {
  id: number;
  enabled: boolean;
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  images: string[];
  price: string;
  priceNote: string;
  duration: string;
  meetingPoint: string;
  groupSize: string;
  included: string[];
  excluded: string[];
  itinerary: TourStop[];
  faqs: FaqItem[];
};

export type TourBookingStatus = "new" | "confirmed" | "cancelled";

export type TourBooking = {
  id: string;
  createdAt: string;
  tourId: number;
  tourTitle: string;
  date: string;
  adults: number;
  children: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: TourBookingStatus;
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const str = (value: unknown, max = 200) => (typeof value === "string" ? value.slice(0, max) : "");
const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.slice(0, 200)) : [];

export function normalizeTours(value: unknown): TourItem[] {
  if (!Array.isArray(value)) return [];
  const usedSlugs = new Set<string>();
  return value
    .filter((item): item is Partial<TourItem> => Boolean(item) && typeof item === "object")
    .map((item, index) => {
      const title = str(item.title, 160);
      let slug = slugify(str(item.slug, 120) || title) || `tour-${index + 1}`;
      while (usedSlugs.has(slug)) slug = `${slug}-${index + 1}`;
      usedSlugs.add(slug);
      return {
        id: typeof item.id === "number" ? item.id : index + 1,
        enabled: item.enabled !== false,
        slug,
        title,
        category: str(item.category, 60),
        summary: str(item.summary, 400),
        description: typeof item.description === "string" ? item.description : "",
        images: list(item.images).slice(0, 20),
        price: str(item.price, 60),
        priceNote: str(item.priceNote, 60),
        duration: str(item.duration, 60),
        meetingPoint: str(item.meetingPoint, 160),
        groupSize: str(item.groupSize, 60),
        included: list(item.included).slice(0, 30),
        excluded: list(item.excluded).slice(0, 30),
        itinerary: Array.isArray(item.itinerary)
          ? (item.itinerary as unknown[])
              .filter((stop): stop is Partial<TourStop> => Boolean(stop) && typeof stop === "object")
              .map((stop, stopIndex) => ({
                id: typeof stop.id === "number" ? stop.id : stopIndex + 1,
                title: str(stop.title, 160),
                text: str(stop.text, 600),
              }))
              .slice(0, 30)
          : [],
        faqs: normalizeFaqs(item.faqs),
      };
    });
}

export function visibleTours(tours: TourItem[] | undefined) {
  return (tours ?? []).filter((tour) => tour.enabled && tour.title.trim());
}
