export function normalizeTel(phone: string) {
  return phone.replace(/\s+/g, "");
}

export function toTelHref(phone: string) {
  return `tel:${normalizeTel(phone)}`;
}

export function toMailtoHref(email: string) {
  return `mailto:${email}`;
}

export function toWhatsAppHref(phone: string, message: string) {
  const cleanPhone = phone.replace(/[^\d+]/g, "").replace("+", "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export const OFFICE_COORDINATES: [number, number] = [-6.165, 39.19];
export const officeDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${OFFICE_COORDINATES[0]},${OFFICE_COORDINATES[1]}`;
