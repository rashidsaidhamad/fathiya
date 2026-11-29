"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { FaClock, FaEnvelope, FaFacebookF, FaInstagram, FaMapMarkerAlt, FaPhone, FaSnapchatGhost, FaTiktok, FaWhatsapp } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import { useSiteContent } from "../hooks/useSiteContent";
import { officeDirectionsUrl, toMailtoHref, toTelHref, toWhatsAppHref } from "../../lib/contactLinks";

const ContactMap = dynamic(() => import("../components/ContactMap"), {
  ssr: false,
  loading: () => <div className="ct-map ct-map--loading" style={{ height: 420 }} />,
});

const heroImage = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1800&q=80";
const secondaryPhone = "+255659741770";
const officeAddress = "Mlandege, Zanzibar Urban/West – Tanzania";
const openingHours = [
  { days: "Monday – Saturday", time: "08:30 – 15:30" },
  { days: "Sunday", time: "Closed" },
];

const socialLinks = [
  { icon: <FaFacebookF size={14} />, href: "https://www.facebook.com/share/18dtiBWTnj/", title: "Facebook" },
  { icon: <FaInstagram size={15} />, href: "https://www.instagram.com/archipelago_properties?igsh=dHQ0NnVrbmxqbno0", title: "Instagram" },
  { icon: <FaTiktok size={14} />, href: "https://www.tiktok.com/@archipelago_properties?_r=1&_t=ZS-95AoJGjwiRR", title: "TikTok" },
  { icon: <FaSnapchatGhost size={15} />, href: "https://www.snapchat.com/add/archipelago2026?share_id=VqMRxcOy5XA&locale=en-GB", title: "Snapchat" },
  { icon: <FaWhatsapp size={15} />, href: "https://wa.me/message/DSUFKUBMIL5HN1", title: "WhatsApp" },
];

export default function ContactPage() {
  const content = useSiteContent();
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [hearAboutUs, setHearAboutUs] = useState<string[]>([]);
  const hearAboutUsOptions = content.contactFormSettings?.hearAboutUsOptions ?? [];
  const whatsappHref = toWhatsAppHref(content.contactActions.whatsapp, content.contactActions.whatsappMessage);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("source", "contact");
    setSending(true);
    setStatus("Sending...");

    try {
      const response = await fetch("/api/contact-submissions", { method: "POST", body: formData });
      if (!response.ok) throw new Error("Failed");
      setStatus("Thanks! Your message was received. We will get back to you soon.");
      setHearAboutUs([]);
      form.reset();
    } catch {
      setStatus("Could not send right now. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const toggleHearAboutUs = (option: string) => {
    setHearAboutUs((prev) => (prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]));
  };

  const cards: { icon: React.ReactNode; title: string; lines: { label: string; href: string; external?: boolean }[]; note?: string }[] = [
    {
      icon: <FaPhone size={16} />,
      title: "Call us",
      lines: [
        { label: content.contactActions.phone, href: toTelHref(content.contactActions.phone) },
        { label: secondaryPhone, href: toTelHref(secondaryPhone) },
      ],
    },
    {
      icon: <FaWhatsapp size={19} />,
      title: "WhatsApp",
      lines: [{ label: "Chat with an agent", href: whatsappHref, external: true }],
      note: "Usually the fastest way to reach us",
    },
    {
      icon: <FaEnvelope size={16} />,
      title: "Email",
      lines: [{ label: content.contactActions.email, href: toMailtoHref(content.contactActions.email) }],
    },
    {
      icon: <FaMapMarkerAlt size={17} />,
      title: "Visit our office",
      lines: [{ label: officeAddress, href: officeDirectionsUrl, external: true }],
    },
  ];

  return (
    <>
      <Navbar forceWhite />
      <PageHero
        image={heroImage}
        eyebrow="Contact us"
        title="Let’s talk about your next move"
        lead="Buying land, renting a home or planning an investment in Zanzibar? Reach out and our team will guide you through every step."
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact us" }]}
      />

      <section className="ct-cards-wrap">
        <div className="h-container">
          <div className="ct-cards">
            {cards.map((card) => (
              <div key={card.title} className="ct-card">
                <span className="ct-card__icon" aria-hidden="true">
                  {card.icon}
                </span>
                <h2>{card.title}</h2>
                {card.lines.map((line) => (
                  <a key={line.label} href={line.href} target={line.external ? "_blank" : undefined} rel={line.external ? "noreferrer" : undefined}>
                    {line.label.includes("@") ? (
                      <>
                        {line.label.split("@")[0]}
                        <wbr />@{line.label.split("@").slice(1).join("@")}
                      </>
                    ) : (
                      line.label
                    )}
                  </a>
                ))}
                {card.note ? <small>{card.note}</small> : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="h-section ct-main">
        <div className="h-container ct-grid">
          <form className="h-form ct-form" onSubmit={handleSubmit}>
            <p className="h-eyebrow">Send a message</p>
            <h3>How can we help?</h3>
            <p>Fill in the form and an agent will contact you, usually within one working day.</p>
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
                <textarea name="message" placeholder="Tell us what you are looking for" rows={5} required />
              </label>
            </div>

            {hearAboutUsOptions.length > 0 ? (
              <fieldset className="ct-chips">
                <legend>
                  How did you hear about us? <span>(optional)</span>
                </legend>
                <div>
                  {hearAboutUsOptions.map((option) => (
                    <label key={option} className={`ct-chip${hearAboutUs.includes(option) ? " is-on" : ""}`}>
                      <input
                        type="checkbox"
                        name="hearAboutUs"
                        value={option}
                        checked={hearAboutUs.includes(option)}
                        onChange={() => toggleHearAboutUs(option)}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {status ? (
              <p className="h-form__status" role="status" style={{ color: status.includes("Could not") ? "#b42318" : "#276749" }}>
                {status}
              </p>
            ) : null}
            <button type="submit" className="h-btn h-btn--primary" disabled={sending}>
              {sending ? "Sending..." : "Send message"}
            </button>
          </form>

          <div className="ct-side">
            <ContactMap height={420} />
            <div className="ct-hours">
              <h3>
                <FaClock size={15} aria-hidden="true" /> Opening hours
              </h3>
              <ul>
                {openingHours.map((row) => (
                  <li key={row.days}>
                    <span>{row.days}</span>
                    <strong className={row.time === "Closed" ? "is-closed" : undefined}>{row.time}</strong>
                  </li>
                ))}
              </ul>
            </div>
            <div className="ct-social">
              <span>Follow us</span>
              <div>
                {socialLinks.map((s) => (
                  <a key={s.title} href={s.href} target="_blank" rel="noreferrer" aria-label={s.title} title={s.title}>
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
