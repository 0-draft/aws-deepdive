import fs from "node:fs";
import path from "node:path";
import { nameFromSlug, titleServices } from "./services";

// Astro runs from web/, so the collected data is one level up.
const ROOT = path.resolve(process.cwd(), "../tracks");
if (!fs.existsSync(ROOT)) throw new Error(`No tracks/ directory at ${ROOT}. Run Astro from web/.`);

export const TRACKS = ["iam", "security", "whats-new", "releases"] as const;

export const KINDS = [
  { id: "news", name: "What's New" },
  { id: "blog", name: "Blog posts" },
  { id: "bulletin", name: "Security bulletins" },
  { id: "release", name: "Releases" },
] as const;
export type Kind = (typeof KINDS)[number]["id"];

const SOURCES: Record<string, { kind: Kind; name: string }> = {
  "rss:aws-whats-new": { kind: "news", name: "What's New" },
  "rss:aws-news-blog": { kind: "blog", name: "AWS News Blog" },
  "rss:aws-security-blog": { kind: "blog", name: "Security Blog" },
  "rss:aws-architecture-blog": { kind: "blog", name: "Architecture Blog" },
  "rss:aws-compute-blog": { kind: "blog", name: "Compute Blog" },
  "rss:aws-containers-blog": { kind: "blog", name: "Containers Blog" },
  "rss:aws-security-bulletins": { kind: "bulletin", name: "Security bulletins" },
};

interface Raw {
  source: string;
  url: string;
  title: string;
  summary: string;
  published_at: string;
  fetched_at: string;
  tags: string[];
}

export interface Entry {
  kind: Kind;
  source: string;
  url: string;
  title: string;
  date: string;
  week: string;
  services: string[];
}

export function isoWeek(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const week = Math.ceil(((d.valueOf() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Monday of an ISO week. */
export function monday(week: string): Date {
  const [year, n] = week.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  return new Date(jan4.valueOf() + ((n - 1) * 7 - ((jan4.getUTCDay() || 7) - 1)) * 86_400_000);
}

export const day = (d: Date | string, year = false) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

export function weekLabel(week: string): string {
  const from = monday(week);
  const to = new Date(from.valueOf() + 6 * 86_400_000);
  const sameMonth = from.getUTCMonth() === to.getUTCMonth();
  return `${sameMonth ? from.getUTCDate() : day(from)}–${day(to)}`;
}

// The bulletin feed stamped entries with the day it was read. The real date is in the text,
// as either 2026/04/24 or 05/13/2026.
function bulletinDate(summary: string): string | null {
  const m = /Publication Date:\s*(\d+)\/(\d+)\/(\d+)/.exec(summary);
  if (!m) return null;
  let [y, mo, d] = m[1].length === 4 ? [m[1], m[2], m[3]] : [m[3], m[1], m[2]];
  // One bulletin has the day before the month.
  if (Number(mo) > 12) [mo, d] = [d, mo];
  // Number() because another says "06/025/2026".
  const iso = [y, mo, d].map((n) => String(Number(n)).padStart(2, "0")).join("-");
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

function toEntry(r: Raw): Entry {
  const known = SOURCES[r.source];
  const kind = known?.kind ?? "release";
  const date =
    (kind === "bulletin" ? bulletinDate(r.summary) : null) ?? r.published_at.slice(0, 10);
  const slugs = r.tags.flatMap((t) => t.split(",")).flatMap((t) => t.split("general:products/")[1] ?? []);
  const services = new Set([
    ...slugs.flatMap((s) => nameFromSlug(s) ?? []),
    ...titleServices(r.title),
    ...(kind === "blog" ? r.tags.flatMap(titleServices) : []),
  ]);
  return {
    kind,
    source: known?.name ?? r.source.replace("github:", ""),
    url: r.url,
    title: r.title.trim(),
    date,
    week: isoWeek(date),
    services: kind === "release" ? [] : [...services].sort(),
  };
}

function load() {
  const byUrl = new Map<string, Raw>();
  for (const track of TRACKS) {
    const file = path.join(ROOT, track, "data/scored.json");
    // The same story was filed under two tracks, so it is counted once here.
    for (const r of JSON.parse(fs.readFileSync(file, "utf-8")) as Raw[]) byUrl.set(r.url, r);
  }
  const raw = [...byUrl.values()];
  const fetched = raw.map((r) => r.fetched_at.slice(0, 10)).sort();
  return {
    entries: raw.map(toEntry).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)),
    from: fetched[0],
    to: fetched[fetched.length - 1],
  };
}

export const { entries, from, to } = load();

/** Weeks of 2026 get a page each; the few older entries share one. */
export const FIRST_WEEK = "2026-W01";
export const weekPage = (e: Entry) => (e.week < FIRST_WEEK ? "earlier" : e.week);
export const weeks = [...new Set(entries.map(weekPage))].sort((a, b) =>
  a === "earlier" ? 1 : b === "earlier" ? -1 : b.localeCompare(a),
);

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const services = [...new Set(entries.flatMap((e) => e.services))]
  .map((name) => ({
    name,
    slug: slugify(name),
    // "Amazon EC2" is looked up under E.
    sort: name.replace(/^(Amazon|AWS) /, ""),
    entries: entries.filter((e) => e.services.includes(name)),
  }))
  .sort((a, b) => a.sort.localeCompare(b.sort));
