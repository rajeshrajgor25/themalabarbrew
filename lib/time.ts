// Cafe runs on Indian time; Vercel runs on UTC. All "today" logic uses IST.
const IST = 5.5 * 3600 * 1000;
const DAY = 86400000;
export function dayStartIST(ms = Date.now()) {
  return new Date(Math.floor((ms + IST) / DAY) * DAY - IST);
}
export function todayStr() {
  return new Date(Date.now() + IST).toISOString().slice(0, 10);
}
export function dateStrIST(iso: string) {
  return new Date(new Date(iso).getTime() + IST).toISOString().slice(0, 10);
}
export function rangeIST(from: string, to: string) {
  const a = dayStartIST(new Date(from + "T00:00:00Z").getTime());
  const b = new Date(dayStartIST(new Date(to + "T00:00:00Z").getTime()).getTime() + DAY);
  return { start: a.toISOString(), end: b.toISOString() };
}
