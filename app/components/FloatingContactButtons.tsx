"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { useSiteContent } from "../hooks/useSiteContent";
import { defaultSiteContent } from "../../lib/siteContent";
import { toWhatsAppHref } from "../../lib/contactLinks";
import ChatWidget from "./ChatWidget";

// Bottom-right stack of floating buttons: the chat assistant sits above WhatsApp.
export default function FloatingContactButtons() {
  const pathname = usePathname();
  const content = useSiteContent();
  const whatsapp = content.contactActions.whatsapp?.trim();
  const chatbot = content.chatbot ?? defaultSiteContent.chatbot;
  const loaded = content !== defaultSiteContent;

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div className={`floating-contact-stack${pathname?.startsWith("/properties/") || pathname?.startsWith("/tours/") ? " is-raised" : ""}`}>
      {loaded && chatbot.enabled ? (
        <ChatWidget
          name={chatbot.name?.trim() || defaultSiteContent.chatbot.name}
          saveHistory={chatbot.saveHistory !== false}
          greeting={chatbot.greeting?.trim() || defaultSiteContent.chatbot.greeting}
          logoUrl={content.homePage.companyLogoUrl?.trim() || "/logo.webp"}
          whatsapp={whatsapp}
          whatsappMessage={content.contactActions.whatsappMessage}
        />
      ) : null}
      {whatsapp ? (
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
      ) : null}
    </div>
  );
}
