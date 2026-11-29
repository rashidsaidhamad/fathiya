import { adPlacements, type AdItem, type AdPlacement } from "./siteContent";

// Only allow links that are safe to put in an href: site paths, web, phone and email.
export function safeAdLink(value: unknown) {
  const link = typeof value === "string" ? value.trim() : "";
  if (!link) return "";
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  if (/^(https?:|mailto:|tel:)/i.test(link)) return link;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(link)) return `https://${link}`;
  return "";
}

export function isExternalLink(link: string) {
  return /^https?:/i.test(link);
}

export function normalizeAds(value: unknown): AdItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Partial<AdItem> => Boolean(item) && typeof item === "object")
    .map((item, index) => ({
      id: typeof item.id === "number" ? item.id : index + 1,
      enabled: item.enabled !== false,
      title: typeof item.title === "string" ? item.title : "",
      text: typeof item.text === "string" ? item.text : "",
      image: typeof item.image === "string" ? item.image : "",
      linkUrl: safeAdLink(item.linkUrl),
      buttonLabel: typeof item.buttonLabel === "string" ? item.buttonLabel : "",
      placements: Array.isArray(item.placements)
        ? adPlacements.filter((placement) => item.placements?.includes(placement))
        : [],
    }));
}

export function adsForPlacement(ads: AdItem[] | undefined, placement: AdPlacement) {
  return (ads ?? []).filter(
    (ad) => ad.enabled && ad.placements.includes(placement) && (ad.title.trim() || ad.image.trim()),
  );
}
