"use client";

import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa";

type TourBookingFormProps = {
  tourId: number;
  tourTitle: string;
  whatsappHref: string;
};

function todayIso() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function TourBookingForm({ tourId, tourTitle, whatsappHref }: TourBookingFormProps) {
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "error"; text: string }>({ kind: "idle", text: "" });
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setStatus({ kind: "idle", text: "" });
    try {
      const response = await fetch("/api/tour-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, tourId }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setStatus({ kind: "error", text: payload?.error ?? "Could not send your request. Please try again." });
        return;
      }
      setStatus({ kind: "ok", text: "Thank you! Your booking request was sent. We will contact you shortly to confirm." });
      form.reset();
    } catch {
      setStatus({ kind: "error", text: "Could not send your request. Please check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="tb-form" onSubmit={submit} aria-label={`Book ${tourTitle}`}>
      <label className="h-field">
        Date*
        <input type="date" name="date" min={todayIso()} required />
      </label>
      <div className="tb-form__row">
        <label className="h-field">
          Adults*
          <input type="number" name="adults" min={1} max={50} defaultValue={2} required />
        </label>
        <label className="h-field">
          Children
          <input type="number" name="children" min={0} max={50} defaultValue={0} />
        </label>
      </div>
      <label className="h-field">
        Full name*
        <input type="text" name="name" autoComplete="name" required maxLength={120} />
      </label>
      <label className="h-field">
        Phone / WhatsApp
        <input type="tel" name="phone" autoComplete="tel" placeholder="+255" maxLength={40} />
      </label>
      <label className="h-field">
        Email
        <input type="email" name="email" autoComplete="email" placeholder="you@example.com" maxLength={160} />
      </label>
      <label className="h-field">
        Message
        <textarea name="message" rows={3} placeholder="Hotel pickup, special requests…" maxLength={1000} />
      </label>
      {status.text ? (
        <p className={`tb-form__status tb-form__status--${status.kind}`} role="status">
          {status.text}
        </p>
      ) : null}
      <button type="submit" className="h-btn h-btn--primary" disabled={busy}>
        {busy ? "Sending..." : "Request booking"}
      </button>
      <a className="pca-btn pca-btn--wa" href={whatsappHref} target="_blank" rel="noreferrer">
        <FaWhatsapp size={17} aria-hidden="true" /> Book on WhatsApp
      </a>
      <p className="tb-form__note">No payment now. We confirm availability first.</p>
    </form>
  );
}
