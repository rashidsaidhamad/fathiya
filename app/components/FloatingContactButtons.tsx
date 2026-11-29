"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { useSiteContent } from "../hooks/useSiteContent";
import { toWhatsAppHref } from "../../lib/contactLinks";

// Bottom-right stack of floating buttons. The chatbot button will sit above WhatsApp.
export default function FloatingContactButtons() {
  const pathname = usePathname();
  const content = useSiteContent();
  const whatsapp = content.contactActions.whatsapp?.trim();

  if (pathname?.startsWith("/admin") || !whatsapp) return null;

  return (
    <div className={`floating-contact-stack${pathname?.startsWith("/properties/") ? " is-raised" : ""}`}>
      <a
        className="floating-contact-button floating-whatsapp"
        href={toWhatsAppHref(whatsapp, content.contactActions.whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        title="Chat with us on WhatsApp"
      >
        <FaWhatsapp size={30} aria-hidden="true" />
      </a>
    </div>
  );
}
