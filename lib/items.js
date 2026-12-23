import { LESSONS, DSA, PLAN } from "./content";

export const TRACKS = {
  js: "JavaScript", react: "React and Next.js", node: "Node and Express",
  sql: "PostgreSQL", build: "Build and design",
};
export const plan = PLAN.map(day => day.map(x => (typeof x === "number" ? "lc-" + x : x)));
const planned = new Set(plan.flat());
export const items = {};
for (const l of LESSONS)
  items[l.id] = { ...l, href: `/topics/${l.track}/${l.id}`, meta: `${TRACKS[l.track]}, ${l.mins} min${planned.has(l.id) ? "" : ", extra"}` };
for (const [n, slug, title, level, pattern, hint] of DSA)
  items["lc-" + n] = {
    id: "lc-" + n, track: "dsa", title: `${n}. ${title}`, hint, pattern,
    level: level === "E" ? "Easy" : "Medium",
    href: `https://leetcode.com/problems/${slug}/`,
    meta: `${level === "E" ? "Easy" : "Medium"}, ${pattern}`,
  };
export const allIds = Object.keys(items);
export const idsOf = track => allIds.filter(id => items[id].track === track);

// Dates are plain "YYYY-MM-DD" strings, handled in UTC so no time zone can shift them.
export const addDays = (s, n) => {
  const d = new Date(s + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const weekday = s => new Date(s + "T00:00:00Z").getUTCDay();
const W = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const nice = s => `${W[weekday(s)]} ${+s.slice(8)} ${M[+s.slice(5, 7) - 1]}`;
export const todayIn = (timeZone, when = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(when));
