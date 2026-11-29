"use client";

import Link from "next/link";
import { FaBullseye, FaEnvelope, FaEye, FaFacebookF, FaHandshake, FaInstagram, FaLayerGroup, FaLinkedinIn, FaPhone, FaWhatsapp } from "react-icons/fa";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ContactSection from "../components/ContactSection";
import ExpandableDescription from "../components/ExpandableDescription";
import { useInView } from "../hooks/useInView";
import { useSiteContent } from "../hooks/useSiteContent";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "../../lib/contactLinks";
import { defaultSiteContent } from "../../lib/siteContent";

const heroImage = "https://images.unsplash.com/photo-1460317442991-0ec209397118?w=1920&q=80";
const aboutImageMain = "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=1200&q=80";
const aboutImageSmall = "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&q=80";

const companyPillars = [
  {
    icon: <FaBullseye size={20} />,
    title: "Our Mission",
    text: "Our mission is to provide safe, transparent, and professional real estate services in Zanzibar. We help clients buy land, sell or rent properties, and complete investments with full legal compliance.",
  },
  {
    icon: <FaEye size={20} />,
    title: "Our Vision",
    text: "Our vision is to become one of the most trusted and leading real estate companies in Zanzibar by setting high standards in professionalism, legal compliance, and client satisfaction.",
  },
  {
    icon: <FaHandshake size={21} />,
    title: "Our Values",
    text: "At Archipelago Property Zanzibar Company Ltd, our values guide everything we do: honesty, transparency, integrity, and accountability. We provide clear communication and dependable service at every step.",
  },
  {
    icon: <FaLayerGroup size={19} />,
    title: "Our Resources",
    text: "We combine market knowledge, legal guidance, and verified property information to support every transaction. Our team works with trusted institutions to ensure smooth, secure outcomes for clients.",
  },
];

const highlights = ["Land sales", "Property rentals", "Legal & ZIPA support", "Local & foreign clients"];

export default function CompanyPage() {
  const content = useSiteContent();
  const faqSection = content.companyFaqSection ?? defaultSiteContent.companyFaqSection;
  const faqItems = (faqSection.items ?? []).filter((item) => item.question.trim());
  const { ref: aboutRef, inView: aboutInView } = useInView();
  const { ref: pillarsRef, inView: pillarsInView } = useInView();
  const { ref: teamRef, inView: teamInView } = useInView();
  const { ref: reviewsRef, inView: reviewsInView } = useInView();
  const whatsappHref = toWhatsAppHref(content.contactActions.whatsapp, content.contactActions.whatsappMessage);

  return (
    <main className="cp">
      <Navbar forceWhite />

      <section className="cp-hero">
        <div className="cp-hero__bg" style={{ backgroundImage: `url('${heroImage}')` }} aria-hidden="true" />
        <div className="cp-hero__shade" aria-hidden="true" />
        <div className="h-container cp-hero__inner">
          <nav className="cp-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Our company</span>
          </nav>
          <p className="h-eyebrow">Get to know our talented team</p>
          <h1 className="cp-hero__title">More about us</h1>
          <p className="cp-hero__lead">
            A Zanzibar real estate company helping local and foreign clients buy, rent and invest with confidence.
          </p>
          <div className="h-actions">
            <a href="#team" className="h-btn h-btn--primary">
              Meet the team
            </a>
            <a href="#contact" className="h-btn h-btn--light">
              Contact us
            </a>
          </div>
        </div>
      </section>

      <section className="h-section">
        <div ref={aboutRef} className="h-container cp-about">
          <div className={`cp-about__copy h-reveal${aboutInView ? " is-visible" : ""}`}>
            <p className="h-eyebrow">Who we are</p>
            <h2 className="h-title">About our company</h2>
            <p className="cp-text">
              Archipelago Property Zanzibar Company Ltd is a professional real estate company based in Mlandege, Zanzibar.
              We specialize in land sales, property rentals, and full investment support for local and foreign clients.
            </p>
            <p className="cp-text">
              Our main goal is to help clients invest in Zanzibar safely, legally, and with confidence. We understand that
              buying land or property can be complex, especially for foreign investors, so we provide clear guidance,
              honest advice, and complete support through every step.
            </p>
            <p className="cp-text">
              Whether you are buying land, renting a property, or planning a larger investment project, our experienced
              team ensures each process is handled professionally and transparently.
            </p>
            <ul className="cp-chips">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className={`cp-about__media h-reveal${aboutInView ? " is-visible" : ""}`} style={{ transitionDelay: "0.12s" }}>
            <div className="cp-about__img" style={{ backgroundImage: `url('${aboutImageMain}')` }} aria-hidden="true" />
            <div className="cp-about__img cp-about__img--small" style={{ backgroundImage: `url('${aboutImageSmall}')` }} aria-hidden="true" />
            <div className="cp-about__card">
              <span className="cp-about__card-icon" aria-hidden="true">
                <FaHandshake size={18} />
              </span>
              <span>
                <strong>Based in Mlandege</strong>
                <small>Zanzibar Urban/West, Tanzania</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="h-section h-section--sand">
        <div ref={pillarsRef} className="h-container">
          <div className="h-head h-head--center">
            <p className="h-eyebrow">What drives us</p>
            <h2 className="h-title">Mission, vision &amp; values</h2>
          </div>
          <div className="cp-pillars">
            {companyPillars.map((pillar, i) => (
              <article
                key={pillar.title}
                className={`cp-pillar h-reveal${pillarsInView ? " is-visible" : ""}`}
                style={{ transitionDelay: `${i * 0.1}s` }}
              >
                <span className="cp-pillar__icon" aria-hidden="true">
                  {pillar.icon}
                </span>
                <h3>{pillar.title}</h3>
                <p>{pillar.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="team" className="h-section" style={{ scrollMarginTop: 70 }}>
        <div ref={teamRef} className="h-container">
          <div className="h-head h-head--center">
            <p className="h-eyebrow">Our agents</p>
            <h2 className="h-title">Meet our team</h2>
            <p className="h-lead">
              If you want the best care possible for your real estate needs, our certified professionals are here to help.
            </p>
          </div>
          <div className="cp-team">
            {content.companyTeam.map((member, i) => {
              const socials = [
                member.facebook ? { href: member.facebook, label: "Facebook", icon: <FaFacebookF size={13} /> } : null,
                member.instagram ? { href: member.instagram, label: "Instagram", icon: <FaInstagram size={14} /> } : null,
                member.linkedin ? { href: member.linkedin, label: "LinkedIn", icon: <FaLinkedinIn size={14} /> } : null,
              ].filter((item): item is { href: string; label: string; icon: React.ReactElement } => item !== null);

              return (
                <article
                  key={member.id}
                  className={`cp-member h-reveal${teamInView ? " is-visible" : ""}`}
                  style={{ transitionDelay: `${Math.min(i, 4) * 0.1}s` }}
                >
                  <div className="cp-member__photo">
                    {member.image ? (
                      <div className="cp-member__img" style={{ backgroundImage: `url('${member.image.replace(/'/g, "%27")}')` }} role="img" aria-label={member.name} />
                    ) : (
                      <div className="cp-member__img cp-member__img--empty" aria-hidden="true">
                        {member.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    {socials.length > 0 ? (
                      <div className="cp-member__socials">
                        {socials.map((social) => (
                          <a key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={`${member.name} on ${social.label}`}>
                            {social.icon}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="cp-member__body">
                    <h3>{member.name}</h3>
                    {member.role ? <p className="cp-member__role">{member.role}</p> : null}
                    {member.description?.trim() ? (
                      <ExpandableDescription
                        description={member.description}
                        maxLength={120}
                        color="#6b7280"
                        fontSize="14px"
                        marginBottom="0"
                        lineHeight={1.65}
                        collapsedLines={2}
                      />
                    ) : null}
                    <div className="cp-member__contact">
                      {member.whatsapp ? (
                        <a
                          className="cp-member__btn cp-member__btn--wa"
                          href={toWhatsAppHref(member.whatsapp, content.contactActions.whatsappMessage)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Chat with ${member.name} on WhatsApp`}
                          title="WhatsApp"
                        >
                          <FaWhatsapp size={16} aria-hidden="true" />
                        </a>
                      ) : null}
                      {member.phone ? (
                        <a className="cp-member__btn" href={toTelHref(member.phone)} aria-label={`Call ${member.name}`} title={member.phone}>
                          <FaPhone size={13} aria-hidden="true" />
                        </a>
                      ) : null}
                      {member.email ? (
                        <a className="cp-member__btn" href={toMailtoHref(member.email)} aria-label={`Email ${member.name}`} title={member.email}>
                          <FaEnvelope size={14} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {content.companyTestimonials.length > 0 ? (
        <section id="testimonials" className="h-section h-section--sand" style={{ scrollMarginTop: 70 }}>
          <div ref={reviewsRef} className="h-container">
            <div className="h-head h-head--center">
              <p className="h-eyebrow">Testimonials</p>
              <h2 className="h-title">What our clients say</h2>
              <p className="h-lead">Real feedback from clients who bought, sold and invested with our support.</p>
            </div>
            <div className="h-cards cp-reviews">
              {content.companyTestimonials.map((item, i) => (
                <figure
                  key={item.id}
                  className={`h-quote h-reveal${reviewsInView ? " is-visible" : ""}`}
                  style={{ margin: 0, transitionDelay: `${Math.min(i, 3) * 0.1}s` }}
                >
                  <span className="h-quote__mark" aria-hidden="true">&ldquo;</span>
                  <div className="h-quote__stars" aria-label={`${item.stars} out of 5 stars`}>
                    {"★".repeat(Math.max(1, Math.min(5, item.stars)))}
                  </div>
                  <blockquote className="h-quote__text" style={{ margin: 0 }}>
                    <ExpandableDescription
                      description={item.text}
                      maxLength={180}
                      color="#3f4452"
                      fontSize="15px"
                      marginBottom="0"
                      lineHeight={1.75}
                    />
                  </blockquote>
                  <figcaption className="h-quote__author">
                    <span className="h-avatar" aria-hidden="true">
                      {item.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <p className="h-quote__name">{item.name}</p>
                      <p className="h-quote__role">{item.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
            {content.companyTestimonials.length > 1 ? <p className="h-swipe-hint">Swipe to see more →</p> : null}
          </div>
        </section>
      ) : null}

      {faqItems.length > 0 ? (
        <section className="h-section">
          <div className="h-container cp-faq">
            <div className="cp-faq__intro">
              <p className="h-eyebrow">FAQ</p>
              <h2 className="h-title">{faqSection.title}</h2>
              {faqSection.description ? <p className="h-lead">{faqSection.description}</p> : null}
              <div className="cp-faq__help">
                <strong>Still have questions?</strong>
                <span>Our team will answer you directly.</span>
                <a href={whatsappHref} target="_blank" rel="noreferrer" className="h-btn h-btn--primary h-btn--sm">
                  <FaWhatsapp size={16} aria-hidden="true" />
                  Ask on WhatsApp
                </a>
              </div>
            </div>
            <div className="cp-faq__list">
              {faqItems.map((item, i) => (
                <details key={item.id} className="faq-item" open={i === 0}>
                  <summary>{item.question}</summary>
                  {item.answer.trim() ? <p>{item.answer}</p> : null}
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <ContactSection
        source="company"
        eyebrow="Work with us"
        titleLine1="Plan your next"
        titleLine2="transaction with us."
        lead="Our experts would love to share their knowledge and help you buy, sell, rent or invest in Zanzibar."
      />

      <Footer />
    </main>
  );
}
