"use client";
import { useState, useEffect } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp, FaLinkedinIn, FaTiktok, FaSnapchatGhost, FaPhone } from "react-icons/fa";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSiteContent } from "../hooks/useSiteContent";
import { toTelHref, toWhatsAppHref } from "../../lib/contactLinks";

export default function Navbar({ forceWhite = false }: { forceWhite?: boolean }) {
  const [scrolledState, setScrolledState] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const scrolled = forceWhite || !isHomePage || scrolledState;
  const content = useSiteContent();
  const companyLogoUrl = content.homePage.companyLogoUrl?.trim() || "/logo.webp";

  useEffect(() => {
    if (forceWhite || !isHomePage) return;
    const handleScroll = () => setScrolledState(window.scrollY > 80);
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [forceWhite, isHomePage]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    document.body.classList.toggle("menu-open", menuOpen);
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("menu-open");
    };
  }, [menuOpen]);

  const socialLinks = [
    { icon: <FaInstagram size={14} />, href: "https://www.instagram.com/archipelago_properties?igsh=dHQ0NnVrbmxqbno0", title: "Instagram" },
    {
      icon: <FaWhatsapp size={14} />,
      href: "https://wa.me/message/DSUFKUBMIL5HN1",
      title: "WhatsApp",
    },
    { icon: <FaLinkedinIn size={14} />, href: "#", title: "LinkedIn" },
    { icon: <FaTiktok size={14} />, href: "https://www.tiktok.com/@archipelago_properties?_r=1&_t=ZS-95AoJGjwiRR", title: "TikTok" },
    { icon: <FaSnapchatGhost size={14} />, href: "https://www.snapchat.com/add/archipelago2026?share_id=VqMRxcOy5XA&locale=en-GB", title: "Snapchat" },
    { icon: <FaFacebookF size={14} />, href: "https://www.facebook.com/share/18dtiBWTnj/", title: "Facebook" },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname?.startsWith(href) ?? false);

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Properties", href: "/properties" },
    { label: "Tours", href: "/tours" },
    { label: "Our company", href: "/company" },
    { label: "Blog", href: "/blog" },
    { label: "Contact Us", href: "/contact" },
  ];

  return (
    <header
      className={`nav-root${scrolled ? " is-solid" : ""}`}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 2000,
        height: "70px",
        overflow: "visible",
        backgroundColor: scrolled ? "#1a1e2e" : "transparent",
        boxShadow: "none",
        transition: "background-color 0.4s ease, box-shadow 0.4s ease",
        padding: "0 40px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {/* Left Nav */}
      <nav className="nav-links" style={{ display: "flex", gap: "32px" }}>
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className={`nav-link${isActive(item.href) ? " is-active" : ""}`}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <button
        type="button"
        className="nav-menu-btn"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
        aria-controls="mobile-sidebar"
        style={{
          display: "none",
          border: "1px solid rgba(255,255,255,0.5)",
          background: "transparent",
          color: "#fff",
          borderRadius: "8px",
          padding: "8px 10px",
          fontSize: "18px",
          cursor: "pointer",
          zIndex: 3001,
        }}
      >
        {menuOpen ? "×" : "☰"}
      </button>

      {/* Center Logo — hangs below when transparent, fits inside when scrolled */}
      <div
        className="nav-logo-wrap"
        style={{
          position: "absolute",
          left: "50%",
          top: scrolled ? "50%" : "8px",
          transform: scrolled ? "translate(-50%, -50%)" : "translateX(-50%)",
          textAlign: "center",
          zIndex: 1001,
          transition: "top 0.4s ease, transform 0.4s ease",
        }}
      >
        <img
          src={companyLogoUrl}
          alt="Archipelago Real Estate"
          style={{
            height: scrolled ? "54px" : "105px",
            width: "auto",
            transition: "height 0.4s ease",
            cursor: "pointer",
          }}
        />
      </div>

      {/* Right Phone */}
      <a className="nav-phone" href={toTelHref(content.contactActions.phone)} style={{ display: "flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
        <FaPhone size={16} color="#c49a6c" />
        <span style={{ color: "#fff", fontSize: "14px", fontWeight: 700 }}>
          {content.contactActions.phone}
        </span>
      </a>

      {/* Floating side social icons — only visible before scroll */}
      {!scrolled && (
      <div
        className="nav-social"
        style={{
          position: "fixed",
          right: "16px",
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          zIndex: 999,
        }}
      >
        {socialLinks.map((s, i) => (
          <a
            key={i}
            href={s.href}
            title={s.title}
            className="social-icon"
            target="_blank"
            rel="noreferrer"
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              backgroundColor: "rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              textDecoration: "none",
              transition: "background-color 0.3s ease",
            }}
          >
            {s.icon}
          </a>
        ))}
      </div>
      )}

      {menuOpen && (
        <div
          className="nav-mobile-panel"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(7,10,20,0.5)",
            zIndex: 2500,
          }}
          onClick={() => setMenuOpen(false)}
        >
          <div id="mobile-sidebar" className="nav-drawer" onClick={(e) => e.stopPropagation()}>
            {navItems.map((item) => (
              <Link
                key={`mobile-${item.label}`}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`nav-drawer__link${isActive(item.href) ? " is-active" : ""}`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.label}
                <span aria-hidden="true">›</span>
              </Link>
            ))}
            <div className="nav-drawer__actions">
              <a href={toTelHref(content.contactActions.phone)} className="h-btn h-btn--light">
                <FaPhone size={14} aria-hidden="true" />
                {content.contactActions.phone}
              </a>
              <a
                href={toWhatsAppHref(content.contactActions.whatsapp, content.contactActions.whatsappMessage)}
                target="_blank"
                rel="noreferrer"
                className="h-btn h-btn--primary"
              >
                <FaWhatsapp size={16} aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
