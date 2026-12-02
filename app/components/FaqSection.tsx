import type { FaqItem } from "../../lib/siteContent";

type FaqSectionProps = {
  faqs: FaqItem[] | undefined;
  title?: string;
};

export default function FaqSection({ faqs, title = "Frequently asked questions" }: FaqSectionProps) {
  const items = (faqs ?? []).filter((item) => item.question?.trim());
  if (items.length === 0) return null;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <section style={{ background: "#fff", borderRadius: 6, padding: 20, boxShadow: "0 1px 2px rgba(20,24,38,0.06)", border: "1px solid #ece6dd" }}>
      <p style={{ margin: 0, color: "#c49a6c", fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase", fontSize: 12 }}>FAQs</p>
      <h2 style={{ margin: "6px 0 14px", fontSize: 20, fontFamily: "Georgia, serif", color: "#111827" }}>{title}</h2>
      <div style={{ display: "grid", gap: 10 }}>
        {items.map((item) => (
          <details key={item.id} className="faq-item">
            <summary>{item.question}</summary>
            {item.answer?.trim() ? <p>{item.answer}</p> : null}
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </section>
  );
}
