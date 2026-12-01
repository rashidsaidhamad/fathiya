import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TourBooking, TourBookingStatus } from "./tours";

const dataDir = path.join(process.cwd(), "data");
const bookingsPath = path.join(dataDir, "tour-bookings.json");
const MAX_BOOKINGS = 2000;

// Writes are queued so two bookings arriving together cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<TourBooking[]> {
  try {
    const parsed = JSON.parse(await readFile(bookingsPath, "utf8"));
    return Array.isArray(parsed) ? (parsed as TourBooking[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(bookings: TourBooking[]) {
  await mkdir(dataDir, { recursive: true });
  const temp = `${bookingsPath}.tmp`;
  await writeFile(temp, JSON.stringify(bookings, null, 2), "utf8");
  await rename(temp, bookingsPath);
}

export function getTourBookings() {
  return readAll();
}

export function addTourBooking(booking: TourBooking) {
  return serialize(async () => {
    const bookings = await readAll();
    bookings.unshift(booking);
    await writeAll(bookings.slice(0, MAX_BOOKINGS));
    return booking;
  });
}

export function updateTourBookingStatus(id: string, status: TourBookingStatus) {
  return serialize(async () => {
    const bookings = await readAll();
    const booking = bookings.find((item) => item.id === id);
    if (!booking) return false;
    booking.status = status;
    await writeAll(bookings);
    return true;
  });
}

export function deleteTourBooking(id: string) {
  return serialize(async () => {
    const bookings = await readAll();
    await writeAll(bookings.filter((item) => item.id !== id));
  });
}
