"use client";
import { useState } from "react";
import { FaMapMarkerAlt, FaPhone, FaEnvelope, FaWhatsapp } from "react-icons/fa";
import { useSiteContent } from "../hooks/useSiteContent";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "../../lib/contactLinks";

const backgroundImage = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1800&q=80";

type ContactSectionProps = {
  source?: "home" | "contact" | "company";
  eyebrow?: string;
  titleLine1?: string;
  titleLine2?: string;
  lead?: string;
};

export default function ContactSection({
  source = "home",
  eyebrow = "Get in touch",
  titleLine1 = "In need of support?",
  titleLine2 = "Let's talk.",
  lead = "Tell us what you are looking for and our team will guide you through every step, from viewing to legal paperwork.",
}: ContactSectionProps = {}) {
  const content = useSiteContent();
  const [formStatus, setFormStatus] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("source", source);

    setSending(true);
    setFormStatus("Sending...");

    try {
      const response = await fetch("/api/contact-submissions", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to submit");
      }

      setFormStatus("Thanks! Your message was received. We will get back to you soon.");
      form.reset();
    } catch {
      setFormStatus("Could not send right now. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const contactItems = [
    { icon: <FaMapMarkerAlt size={17} />, label: "Office", value: "Mlandege, Zanzibar Urban/West – Tanzania" },
    { icon: <FaPhone size={16} />, label: "Call us", value: content.contactActions.phone, href: toTelHref(content.contactActions.phone) },
    { icon: <FaEnvelope size={16} />, label: "Email", value: content.contactActions.email, href: toMailtoHref(content.contactActions.email) },
    {
      icon: <FaWhatsapp size={18} />,
      label: "WhatsApp",
      value: "Chat with an agent",
      href: toWhatsAppHref(content.contactActions.whatsapp, content.contactActions.whatsappMessage),
      external: true,
    },
  ];

  return (
    <section className="h-contact h-section" id="contact">
      <div className="h-contact__bg" style={{ backgroundImage: `url('${backgroundImage}')` }} aria-hidden="true" />
      <div className="h-contact__shade" aria-hidden="true" />

      <div className="h-container h-contact__grid">
        <div className="h-contact__copy">
          <p className="h-eyebrow">{eyebrow}</p>
          <h2 className="h-title">
            {titleLine1}
            <br />
            {titleLine2}
          </h2>
          <p className="h-lead">{lead}</p>
          <ul className="h-contact__list">
            {contactItems.map((item) => {
              const inner = (
                <>
                  <span className="h-contact__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>
                    <small>{item.label}</small>
                    {item.value}
                  </span>
                </>
              );
              return (
                <li key={item.label}>
                  {item.href ? (
                    <a href={item.href} target={item.external ? "_blank" : undefined} rel={item.external ? "noreferrer" : undefined}>
                      {inner}
                    </a>
                  ) : (
                    <div>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <form className="h-form" onSubmit={handleSubmit}>
          <h3>Send us a message</h3>
          <p>We usually reply within one working day.</p>
          <div className="h-form__grid">
            <label className="h-field">
              First name*
              <input type="text" name="firstName" placeholder="First name" autoComplete="given-name" required />
            </label>
            <label className="h-field">
              Last name*
              <input type="text" name="lastName" placeholder="Last name" autoComplete="family-name" required />
            </label>
            <label className="h-field">
              Email*
              <input type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
            </label>
            <label className="h-field">
              Mobile
              <input type="tel" name="phone" placeholder="+255" autoComplete="tel" />
            </label>
            <label className="h-field h-field--full">
              Message*
              <textarea name="message" placeholder="How can we help?" rows={4} required />
            </label>
          </div>
          {formStatus ? (
            <p className="h-form__status" role="status" style={{ color: formStatus.includes("Could not") ? "#b42318" : "#276749" }}>
              {formStatus}
            </p>
          ) : null}
          <button type="submit" className="h-btn h-btn--primary" disabled={sending}>
            {sending ? "Sending..." : "Send message"}
          </button>
        </form>
      </div>
    </section>
  );
}
