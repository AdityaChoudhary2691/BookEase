import { useEffect, useRef, useState } from "react";

/*
  BookEase – shared helpers for the organizer pages and the tickets page.

  Dummy data store: organizer events are kept in localStorage so that
  "Post event" -> "My events" -> "Edit" all work together without a backend.

  Spring Boot later – replace the store functions with API calls:
    loadEvents()      -> GET    /api/organizer/events
    getEvent(id)      -> GET    /api/events/{id}
    upsertEvent(ev)   -> POST   /api/events        (create)
                         PUT    /api/events/{id}   (update)
    removeEvent(id)   -> DELETE /api/events/{id}
*/

/* ---------- formatting ---------- */

const pad = (n) => String(n).padStart(2, "0");

export const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const daysUntil = (iso) => {
  const a = new Date(todayISO() + "T00:00:00");
  const b = new Date(iso + "T00:00:00");
  return Math.round((b - a) / 86400000);
};

// "19:30" -> "7:30 PM"
export const fmtTime = (hhmm) => {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
};

export const dateParts = (iso) => {
  if (!iso) return { day: "--", month: "---", weekday: "", long: "Pick a date" };
  const d = new Date(iso + "T00:00:00");
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }),
    weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
    long: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
  };
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- hooks ---------- */

export function useCountUp(value, ms = 600) {
  const [v, setV] = useState(prefersReducedMotion() ? value : 0);
  const from = useRef(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setV(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - start) / ms);
      const cur = Math.round(a + (value - a) * (1 - Math.pow(1 - p, 3)));
      setV(cur);
      from.current = cur;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return v;
}

export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);
  return [toast, setToast];
}

/* ---------- constants (match the Events / booking pages) ---------- */

export const CATEGORIES = ["Music", "Comedy", "Tech", "Sports"];

export const GRADIENTS = [
  { name: "Violet Rose", cls: "from-[#5b3df5] to-[#d6336c]" },
  { name: "Sunset", cls: "from-[#ff7a18] to-[#af002d]" },
  { name: "Ocean", cls: "from-[#00c6ff] to-[#5b3df5]" },
  { name: "Forest", cls: "from-[#11998e] to-[#38ef7d]" },
  { name: "Gold", cls: "from-[#f7971e] to-[#ffd200]" },
  { name: "Ember", cls: "from-[#ee0979] to-[#ff6a00]" },
  { name: "Orchid", cls: "from-[#8e2de2] to-[#4a00e0]" },
  { name: "Lagoon", cls: "from-[#2193b0] to-[#6dd5ed]" },
];

export const TIERS = [
  { name: "Premium", rows: ["A", "B"], mult: 1.4 },
  { name: "Standard", rows: ["C", "D", "E", "F"], mult: 1 },
  { name: "Economy", rows: ["G", "H"], mult: 0.8 },
];
export const tierPrice = (base, mult) => (base === 0 ? 0 : Math.round((base * mult) / 10) * 10);
export const tierOfSeat = (seat) => TIERS.find((t) => t.rows.includes(seat[0])) || TIERS[1];

/* ---------- dummy organizer events (localStorage) ---------- */

const KEY = "bookease_organizer_events";
const SAMPLE = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";

const seed = () => [
  { id: 101, title: "Neon Monsoon Live", artist: "Neon Monsoon", category: "Music", city: "Delhi", venue: "JLN Stadium", date: daysFromNow(12), time: "19:30", doors: "18:30", duration: "3 hrs", age: "All ages", language: "Hindi, English", about: "A night of electro-pop under open skies, with a full LED light show and a live six-piece band.", bio: "Neon Monsoon is known for layered synths, big choruses and visuals that move with the music.", highlights: ["Full LED light show", "Live band and 2-hour main set", "Food and drink stalls on site"], video: SAMPLE + "ForBiggerBlazes.mp4", gradient: GRADIENTS[0].cls, price: 2499, total: 500, left: 86, status: "live" },
  { id: 102, title: "Open Mic Finals", artist: "Kabir Anand", category: "Comedy", city: "Gurugram", venue: "Kingdom of Dreams", date: daysFromNow(4), time: "20:00", doors: "19:15", duration: "2 hrs 30 min", age: "16+", language: "Hindi, English", about: "The grand finale of the city open-mic season, with the final eight comics competing for the title.", bio: "Kabir Anand is a stand-up comic known for fast, observational sets about everyday Indian life.", highlights: ["Eight finalists", "Audience vote decides the winner", "Seats close to the stage"], video: SAMPLE + "ForBiggerFun.mp4", gradient: GRADIENTS[1].cls, price: 799, total: 200, left: 14, status: "live" },
  { id: 103, title: "Strings & Sunsets", artist: "The Raga Collective", category: "Music", city: "Jaipur", venue: "Amer Fort Lawns", date: daysFromNow(46), time: "18:00", doors: "17:15", duration: "2 hrs 30 min", age: "All ages", language: "Hindi, Urdu", about: "Classical ragas performed at sunset on the fort lawns, with lanterns and traditional seating.", bio: "The Raga Collective is an ensemble of sitar, sarod, tabla and vocals, keeping classical forms alive for new audiences.", highlights: ["Sunset performance", "Lantern-lit lawns", "Very limited seating"], video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: GRADIENTS[4].cls, price: 2999, total: 250, left: 120, status: "live" },
  { id: 104, title: "Indie Night Vol. 4", artist: "Zoya & The Loops", category: "Music", city: "Noida", venue: "Sector 62 Hub", date: daysFromNow(1), time: "19:00", doors: "18:30", duration: "3 hrs", age: "All ages", language: "English, Hindi", about: "A free night of new indie bands, with three acts and an open jam at the end.", bio: "Zoya & The Loops make dreamy, guitar-led pop built around live looping.", highlights: ["Three live acts", "Open jam session", "Free entry, seats are limited"], video: SAMPLE + "ForBiggerBlazes.mp4", gradient: GRADIENTS[6].cls, price: 0, total: 150, left: 71, status: "paused" },
  { id: 105, title: "Hack the Night (24h)", artist: "Open Source Collective", category: "Tech", city: "Ghaziabad", venue: "Tech Park Auditorium", date: daysFromNow(60), time: "18:00", doors: "17:30", duration: "24 hrs", age: "16+", language: "English", about: "A 24-hour hackathon for students and developers, with mentors, snacks and prizes for the top teams.", bio: "The Open Source Collective is a volunteer group that runs coding events and mentoring sessions.", highlights: ["Mentors on site", "Food and drinks all night", "Prizes for the top teams"], video: "", gradient: GRADIENTS[3].cls, price: 0, total: 250, left: 250, status: "draft" },
  { id: 106, title: "Midnight Pulse", artist: "DJ Aurora", category: "Music", city: "Mumbai", venue: "NCPA Open Air", date: daysFromNow(-20), time: "21:00", doors: "20:00", duration: "4 hrs", age: "18+", language: "English", about: "A late-night electronic set by the sea, with deep house, melodic techno and a laser show after midnight.", bio: "DJ Aurora blends melodic techno with Indian folk samples and plays sets built for long dance floors.", highlights: ["4-hour DJ set", "Laser show after midnight", "Chill-out lounge"], video: SAMPLE + "ForBiggerEscapes.mp4", gradient: GRADIENTS[2].cls, price: 1799, total: 300, left: 0, status: "live" },
];

export function saveEvents(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: ignore */
  }
}

export function loadEvents() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fall through to seed */
  }
  const s = seed();
  saveEvents(s);
  return s;
}

export const getEvent = (id) => loadEvents().find((e) => String(e.id) === String(id));

export function upsertEvent(ev) {
  const list = loadEvents();
  const i = list.findIndex((e) => e.id === ev.id);
  if (i >= 0) list[i] = ev;
  else list.unshift(ev);
  saveEvents(list);
  return ev;
}

export function removeEvent(id) {
  saveEvents(loadEvents().filter((e) => e.id !== id));
}

export const nextId = () => Math.max(100, ...loadEvents().map((e) => e.id)) + 1;

// live | paused | draft | ended | soldout
export function statusOf(ev) {
  if (ev.status === "draft") return "draft";
  if (ev.date < todayISO()) return "ended";
  if (ev.status === "paused") return "paused";
  if (ev.left === 0) return "soldout";
  return "live";
}

/* ---------- shared animations ---------- */

export const ANIM_CSS = `
@keyframes bk-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: translateY(0); } }
@keyframes bk-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes bk-slide { from { opacity: 0; transform: translateX(26px); } to { opacity: 1; transform: translateX(0); } }
@keyframes bk-pop { 0% { opacity: 0; transform: scale(0.85); } 60% { transform: scale(1.03); } 100% { opacity: 1; transform: scale(1); } }
@keyframes bk-draw { to { stroke-dashoffset: 0; } }
@keyframes bk-burst { 0% { transform: rotate(var(--a)) translateY(0); opacity: 1; } 100% { transform: rotate(var(--a)) translateY(-90px); opacity: 0; } }
@keyframes bk-shake { 0%,100% { transform: translateX(0); } 15% { transform: translateX(-9px); } 30% { transform: translateX(8px); } 45% { transform: translateX(-6px); } 60% { transform: translateX(4px); } 75% { transform: translateX(-2px); } }
@keyframes bk-scan { 0%,100% { top: 4%; } 50% { top: 94%; } }
@keyframes bk-toast { from { opacity: 0; transform: translate(-50%, 16px); } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes bk-gradient { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
.bk-rise { animation: bk-rise 0.55s cubic-bezier(.2,.8,.2,1) both; }
.bk-fade { animation: bk-fade 0.3s ease-out both; }
.bk-slide { animation: bk-slide 0.4s cubic-bezier(.2,.8,.2,1) both; }
.bk-pop { animation: bk-pop 0.35s ease-out both; }
.bk-draw { animation: bk-draw 0.6s ease-out forwards; }
.bk-burst { animation: bk-burst 0.9s ease-out both; }
.bk-shake { animation: bk-shake 0.5s cubic-bezier(.36,.07,.19,.97); }
.bk-scan { animation: bk-scan 2.6s ease-in-out infinite; }
.bk-toast { animation: bk-toast 0.3s ease-out both; }
.bk-gradient { background-size: 200% 200%; animation: bk-gradient 8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .bk-gradient, .bk-scan, .bk-burst { animation: none; }
  .bk-rise, .bk-fade, .bk-slide, .bk-pop, .bk-toast, .bk-shake { animation-duration: 0.01s; }
}
`;