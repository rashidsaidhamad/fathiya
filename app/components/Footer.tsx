"use client";
import Link from "next/link";
import { FaFacebookF, FaWhatsapp, FaTiktok, FaInstagram, FaLinkedinIn, FaSnapchatGhost, FaMapMarkerAlt, FaPhone, FaEnvelope, FaArrowUp } from "react-icons/fa";
import { useSiteContent } from "../hooks/useSiteContent";
import { toMailtoHref, toTelHref } from "../../lib/contactLinks";

const quickLinks = [
  { label: "Properties", href: "/properties" },
  { label: "Tours", href: "/tours" },
  { label: "About", href: "/company" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
  { label: "Site Map", href: "/site-map" },
];

const policyLinks = [
  { label: "Terms of Use", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

const secondaryPhone = "+255659741770";

export default function Footer() {
  const content = useSiteContent();
  const copyrightYear = content.homePage.copyrightYear?.trim() || String(new Date().getFullYear());
  const copyrightName = content.homePage.copyrightName?.trim() || "Archipelago Property Zanzibar";
  const companyLogoUrl = content.homePage.companyLogoUrl?.trim() || "/logo.webp";
  const socialLinks = [
    { icon: <FaFacebookF size={15} />, href: "https://www.facebook.com/share/18dtiBWTnj/", title: "Facebook" },
    { icon: <FaInstagram size={15} />, href: "https://www.instagram.com/archipelago_properties?igsh=dHQ0NnVrbmxqbno0", title: "Instagram" },
    { icon: <FaWhatsapp size={15} />, href: "https://wa.me/message/DSUFKUBMIL5HN1", title: "WhatsApp" },
    { icon: <FaLinkedinIn size={15} />, href: "#", title: "LinkedIn" },
    { icon: <FaTiktok size={15} />, href: "https://www.tiktok.com/@archipelago_properties?_r=1&_t=ZS-95AoJGjwiRR", title: "TikTok" },
    { icon: <FaSnapchatGhost size={15} />, href: "https://www.snapchat.com/add/archipelago2026?share_id=VqMRxcOy5XA&locale=en-GB", title: "Snapchat" },
  ];

  return (
    <footer className="h-footer">
      <div className="h-container">
        <div className="h-footer__top">
          <div className="h-footer__brand">
            <img src={companyLogoUrl} alt="Archipelago Real Estate" className="h-footer__logo" />
            <p className="h-footer__about">
              Archipelago Property Zanzibar Company Ltd is a trusted real estate company offering land, property, and
              investment support in Zanzibar.
            </p>
            <div className="h-footer__social">
              {socialLinks.map((s) => (
                <a key={s.title} href={s.href} title={s.title} aria-label={s.title} target="_blank" rel="noreferrer">
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4>Contact</h4>
            <ul className="h-footer__list">
              <li>
                <span>
                  <FaMapMarkerAlt size={14} aria-hidden="true" />
                  Mlandege, Zanzibar Urban/West – Tanzania
                </span>
              </li>
              <li>
                <a href={toTelHref(content.contactActions.phone)}>
                  <FaPhone size={13} aria-hidden="true" />
                  {content.contactActions.phone}
                </a>
              </li>
              <li>
                <a href={toTelHref(secondaryPhone)}>
                  <FaPhone size={13} aria-hidden="true" />
                  {secondaryPhone}
                </a>
              </li>
              <li>
                <a href={toMailtoHref(content.contactActions.email)}>
                  <FaEnvelope size={13} aria-hidden="true" />
                  {content.contactActions.email}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4>Quick links</h4>
            <ul className="h-footer__list">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="h-footer__bottom">
          <p>
            © {copyrightYear} {copyrightName}. All rights reserved.
          </p>
          <nav aria-label="Legal">
            {policyLinks.map((link) => (
              <Link key={link.label} href={link.href}>
                {link.label}
              </Link>
            ))}
            <button type="button" className="h-footer__top-btn" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <FaArrowUp size={11} aria-hidden="true" />
              Back to top
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
