import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "../../../lib/adminAuth";
import { getSiteContent } from "../../../lib/contentStore";
import { sendNotificationEmail } from "../../../lib/mailer";
import { addTourBooking, deleteTourBooking, getTourBookings, updateTourBookingStatus } from "../../../lib/tourBookingStore";
import { visibleTours, type TourBooking, type TourBookingStatus } from "../../../lib/tours";

const RATE_LIMIT = { windowMs: 60 * 60 * 1000, max: 8 };
const requestLog = new Map<string, number[]>();

function rateLimited(key: string) {
  const now = Date.now();
  const recent = (requestLog.get(key) ?? []).filter((time) => now - time < RATE_LIMIT.windowMs);
  const limited = recent.length >= RATE_LIMIT.max;
  if (!limited) recent.push(now);
  requestLog.set(key, recent);
  return limited;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const count = (value: unknown, min: number, max: number) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

// Public: a visitor requests a tour booking.
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many booking requests. Please try again later or contact us on WhatsApp." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const content = await getSiteContent();
  const tour = visibleTours(content.tours).find((item) => item.id === Number(body.tourId));
  if (!tour) return NextResponse.json({ error: "This tour is no longer available." }, { status: 404 });

  const date = text(body.date, 10);
  const name = text(body.name, 120);
  const email = text(body.email, 160);
  const phone = text(body.phone, 40);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return NextResponse.json({ error: "Please choose a valid date." }, { status: 400 });
  }
  if (date < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Please choose a date from today onwards." }, { status: 400 });
  }
  if (!name) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!phone && !email) return NextResponse.json({ error: "Please enter a phone number or email so we can confirm." }, { status: 400 });
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });

  const booking: TourBooking = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    tourId: tour.id,
    tourTitle: tour.title,
    date,
    adults: count(body.adults, 1, 50),
    children: count(body.children, 0, 50),
    name,
    email,
    phone,
    message: text(body.message, 1000),
    status: "new",
  };
  await addTourBooking(booking);

  let emailed = false;
  try {
    emailed = await sendNotificationEmail({
      subject: `New tour booking: ${tour.title} on ${date}`,
      replyTo: email || undefined,
      text: [
        `Tour: ${tour.title}`,
        `Date: ${date}`,
        `Guests: ${booking.adults} adult(s), ${booking.children} child(ren)`,
        `Name: ${name}`,
        `Phone: ${phone || "-"}`,
        `Email: ${email || "-"}`,
        "",
        booking.message || "(no message)",
        "",
        "Manage bookings in Admin → Tour bookings.",
      ].join("\n"),
    });
  } catch (error) {
    console.error("Could not send tour booking email", error);
  }

  return NextResponse.json({ ok: true, emailed });
}

// Admin: list bookings.
export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getTourBookings());
}

// Admin: change a booking's status.
export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; status?: unknown } | null;
  const statuses: TourBookingStatus[] = ["new", "confirmed", "cancelled"];
  if (typeof body?.id !== "string" || !statuses.includes(body.status as TourBookingStatus)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const updated = await updateTourBookingStatus(body.id, body.status as TourBookingStatus);
  return updated ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Booking not found." }, { status: 404 });
}

// Admin: delete a booking.
export async function DELETE(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await deleteTourBooking(id);
  return NextResponse.json({ ok: true });
}
