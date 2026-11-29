import type { PropertyItem } from "./siteContent";

// Plots and land listings have no beds or baths worth showing.
export function isLandListing(property: Pick<PropertyItem, "title" | "description">) {
  const text = `${property.title} ${property.description}`.toLowerCase();
  return /\b(plot|land|acre|shamba)\b/.test(text) && !/\b(villa|house|apartment|home)\b/.test(property.title.toLowerCase());
}

export function propertyGallery(property: Pick<PropertyItem, "images" | "image">) {
  const images = (property.images ?? []).filter((item) => typeof item === "string" && item.trim());
  if (images.length > 0) return images;
  return property.image ? [property.image] : [];
}
