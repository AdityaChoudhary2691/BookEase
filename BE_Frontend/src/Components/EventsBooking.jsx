import { useEffect, useMemo, useRef, useState } from "react";

/*
  BookEase – Event details + seat booking page (Tailwind CSS, frontend only)

  Route:  /events/:id
  Usage:  with react-router-dom ->
            const { id } = useParams();
            return <EventBooking eventId={id} />;
          without a router it reads the id from the URL (/events/3) and falls back to event 1.

  Spring Boot later:
  - GET  /api/events/{id}              -> event + details (fields below)
  - GET  /api/events/{id}/seats        -> list of taken/held seat ids, e.g. ["A3","B1"]
  - POST /api/bookings                 body { eventId, seats: ["C3","C4"] } + "Authorization: Bearer <jwt>"
                                       -> 201 { bookingId } or 409 if a seat was just taken
  - The seat hold timer here is frontend-only. Later it can be a Redis key with a TTL
    so held seats are blocked for other users and released automatically.
  - Seat map: taken seats are generated from the event's "left" count for now.
*/

const USE_MOCK = true;
const API_BASE = "http://localhost:8080";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- data (same events as the Events page) ---------- */

const SAMPLE = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";

const EVENTS = [
  { id: 1, artist: "Neon Monsoon", title: "Neon Monsoon Live", category: "Music", city: "Delhi", venue: "JLN Stadium", date: "2026-12-20", price: 2499, total: 500, left: 86, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#5b3df5] to-[#d6336c]" },
  { id: 2, artist: "Kabir Anand", title: "Open Mic Finals", category: "Comedy", city: "Gurugram", venue: "Kingdom of Dreams", date: "2026-12-12", price: 799, total: 200, left: 14, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#ff7a18] to-[#af002d]" },
  { id: 3, artist: "DJ Aurora", title: "Midnight Pulse", category: "Music", city: "Mumbai", venue: "NCPA Open Air", date: "2026-12-27", price: 1799, total: 300, left: 52, video: SAMPLE + "ForBiggerEscapes.mp4", gradient: "from-[#00c6ff] to-[#5b3df5]" },
  { id: 4, artist: "Dr. Meera Rao", title: "DevSummit India 2027", category: "Tech", city: "Bengaluru", venue: "BIEC", date: "2027-01-16", price: 1499, total: 800, left: 412, video: SAMPLE + "ForBiggerJoyrides.mp4", gradient: "from-[#11998e] to-[#38ef7d]" },
  { id: 5, artist: "The Raga Collective", title: "Strings & Sunsets", category: "Music", city: "Jaipur", venue: "Amer Fort Lawns", date: "2027-01-23", price: 2999, total: 250, left: 9, video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: "from-[#f7971e] to-[#ffd200]" },
  { id: 6, artist: "Delhi Runners Club", title: "Half Marathon Expo", category: "Sports", city: "Delhi", venue: "Pragati Maidan", date: "2027-01-09", price: 299, total: 1000, left: 640, video: SAMPLE + "ForBiggerEscapes.mp4", gradient: "from-[#ee0979] to-[#ff6a00]" },
  { id: 7, artist: "Zoya & The Loops", title: "Indie Night Vol. 4", category: "Music", city: "Noida", venue: "Sector 62 Hub", date: "2026-12-15", price: 0, total: 150, left: 71, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#8e2de2] to-[#4a00e0]" },
  { id: 8, artist: "Rohan Mehta", title: "The Laugh Factory Tour", category: "Comedy", city: "Pune", venue: "Hard Rock Café", date: "2027-02-06", price: 999, total: 180, left: 0, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#2193b0] to-[#6dd5ed]" },
  { id: 9, artist: "Ananya Verma", title: "AI & Cloud Bootcamp", category: "Tech", city: "Hyderabad", venue: "HITEX Exhibition Centre", date: "2027-01-30", price: 1999, total: 400, left: 120, video: SAMPLE + "ForBiggerJoyrides.mp4", gradient: "from-[#4776e6] to-[#8e54e9]" },
  { id: 10, artist: "Jaipur Warriors", title: "Kabaddi Fan Night", category: "Sports", city: "Jaipur", venue: "SMS Stadium", date: "2027-02-14", price: 599, total: 600, left: 45, video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: "from-[#f12711] to-[#f5af19]" },
  { id: 11, artist: "Tanvi Kapoor", title: "Roast Night Live", category: "Comedy", city: "Bengaluru", venue: "Chowdiah Memorial Hall", date: "2027-01-18", price: 899, total: 220, left: 180, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#ff0844] to-[#ffb199]" },
  { id: 12, artist: "Ustad Ilyas Khan", title: "Sufi Soul Evenings", category: "Music", city: "Lucknow", venue: "Open Air Amphitheatre", date: "2027-02-20", price: 1299, total: 350, left: 210, video: "", gradient: "from-[#134e5e] to-[#71b280]" },
  { id: 13, artist: "Parashar Rock Project", title: "Rock the Fort", category: "Music", city: "Chandigarh", venue: "Rock Garden Arena", date: "2027-03-05", price: 1599, total: 700, left: 3, video: "https://example.com/not-a-real-video.mp4", gradient: "from-[#232526] to-[#ff512f]" },
  { id: 14, artist: "Open Source Collective", title: "Hack the Night (24h)", category: "Tech", city: "Ghaziabad", venue: "Tech Park Auditorium", date: "2027-02-27", price: 0, total: 250, left: 100, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#00b09b] to-[#96c93d]" },
];

// Extra details per event (sample text). Later this comes from your API.
const DETAILS = {
  1: { time: "7:30 PM", doors: "6:30 PM", duration: "3 hrs", age: "All ages", language: "Hindi, English", about: "A night of electro-pop under open skies, with a full LED light show and a live six-piece band.", bio: "Neon Monsoon is known for layered synths, big choruses and visuals that move with the music.", highlights: ["Full LED light show", "Live band and 2-hour main set", "Food and drink stalls on site"] },
  2: { time: "8:00 PM", doors: "7:15 PM", duration: "2 hrs 30 min", age: "16+", language: "Hindi, English", about: "The grand finale of the city open-mic season, with the final eight comics competing for the title.", bio: "Kabir Anand is a stand-up comic known for fast, observational sets about everyday Indian life.", highlights: ["Eight finalists", "Audience vote decides the winner", "Seats close to the stage"] },
  3: { time: "9:00 PM", doors: "8:00 PM", duration: "4 hrs", age: "18+", language: "English", about: "A late-night electronic set by the sea, with deep house, melodic techno and a laser show after midnight.", bio: "DJ Aurora blends melodic techno with Indian folk samples and plays sets built for long dance floors.", highlights: ["4-hour DJ set", "Laser show after midnight", "Chill-out lounge"] },
  4: { time: "9:30 AM", doors: "8:30 AM", duration: "8 hrs", age: "All ages", language: "English", about: "One day of talks, live demos and workshops on cloud, AI and backend engineering.", bio: "Dr. Meera Rao leads the keynote on building reliable systems at scale.", highlights: ["Keynote and 12 talks", "Hands-on workshops", "Lunch and networking included"] },
  5: { time: "6:00 PM", doors: "5:15 PM", duration: "2 hrs 30 min", age: "All ages", language: "Hindi, Urdu", about: "Classical ragas performed at sunset on the fort lawns, with lanterns and traditional seating.", bio: "The Raga Collective is an ensemble of sitar, sarod, tabla and vocals, keeping classical forms alive for new audiences.", highlights: ["Sunset performance", "Lantern-lit lawns", "Very limited seating"] },
  6: { time: "6:00 AM", doors: "5:00 AM", duration: "6 hrs", age: "All ages", language: "English, Hindi", about: "Race kit collection, running talks and gear stalls before the half marathon.", bio: "Delhi Runners Club is a community of weekend runners that organises training groups across the city.", highlights: ["Bib and kit collection", "Talks by coaches", "Gear and nutrition stalls"] },
  7: { time: "7:00 PM", doors: "6:30 PM", duration: "3 hrs", age: "All ages", language: "English, Hindi", about: "A free night of new indie bands, with three acts and an open jam at the end.", bio: "Zoya & The Loops make dreamy, guitar-led pop built around live looping.", highlights: ["Three live acts", "Open jam session", "Free entry, seats are limited"] },
  8: { time: "8:30 PM", doors: "7:45 PM", duration: "2 hrs", age: "16+", language: "Hindi, English", about: "Rohan Mehta's new tour, with brand-new material on family, travel and bad Wi-Fi.", bio: "Rohan Mehta is a stand-up comic known for dry, deadpan storytelling.", highlights: ["A new hour of material", "Two opening acts", "Meet and greet after the show"] },
  9: { time: "10:00 AM", doors: "9:00 AM", duration: "6 hrs", age: "16+", language: "English", about: "A hands-on bootcamp on cloud deployment and building AI features into real apps.", bio: "Ananya Verma is a cloud architect and instructor focused on practical, project-based teaching.", highlights: ["Live coding labs", "Certificate of participation", "Bring your own laptop"] },
  10: { time: "7:00 PM", doors: "6:00 PM", duration: "3 hrs", age: "All ages", language: "Hindi", about: "A fan night with season highlights, player meet-and-greets and a live kabaddi exhibition match.", bio: "The Jaipur Warriors are the city's pro kabaddi team, loved for their fast raids.", highlights: ["Exhibition match", "Player meet and greet", "Team merchandise stalls"] },
  11: { time: "8:00 PM", doors: "7:15 PM", duration: "2 hrs", age: "18+", language: "Hindi, English", about: "A comedy night where comics roast each other, and the audience can volunteer to be roasted too.", bio: "Tanvi Kapoor is a stand-up comic with a sharp, fast style and a loyal online following.", highlights: ["Live roast battle", "Audience participation", "Strictly 18+"] },
  12: { time: "7:30 PM", doors: "6:45 PM", duration: "2 hrs 30 min", age: "All ages", language: "Urdu, Hindi", about: "An evening of qawwali and Sufi kalam in an open-air amphitheatre under the stars.", bio: "Ustad Ilyas Khan comes from a family of classical vocalists and performs devotional Sufi music.", highlights: ["Live qawwali", "Open-air amphitheatre", "Tea stalls on site"] },
  13: { time: "6:30 PM", doors: "5:30 PM", duration: "4 hrs", age: "All ages", language: "English, Hindi", about: "A loud, guitar-driven rock night with three bands and a closing set from the headliners.", bio: "Parashar Rock Project plays high-energy hard rock with Indian folk influences.", highlights: ["Three bands", "Closing headline set", "Food court on site"] },
  14: { time: "6:00 PM", doors: "5:30 PM", duration: "24 hrs", age: "16+", language: "English", about: "A 24-hour hackathon for students and developers, with mentors, snacks and prizes for the top teams.", bio: "The Open Source Collective is a volunteer group that runs coding events and mentoring sessions.", highlights: ["Mentors on site", "Food and drinks all night", "Prizes for the top teams"] },
};

const FAQ = [
  { q: "How do I enter the venue?", a: "Show the QR code from your booking at the gate. One ticket admits one person. Doors open at the time shown above." },
  { q: "Can I cancel my booking?", a: "You can cancel up to 48 hours before the event for a refund of the ticket price. The convenience fee is not refundable." },
  { q: "What can I bring?", a: "Outside food and drinks, professional cameras, sharp objects and large bags are not allowed. Keep a valid photo ID with you." },
];

/* ---------- seats & pricing ---------- */

const COLS_HALF = 6;
const TIERS = [
  { name: "Premium", rows: ["A", "B"], mult: 1.4 },
  { name: "Standard", rows: ["C", "D", "E", "F"], mult: 1 },
  { name: "Economy", rows: ["G", "H"], mult: 0.8 },
];
const ALL_SEATS = TIERS.flatMap((t) =>
  t.rows.flatMap((r) => Array.from({ length: COLS_HALF * 2 }, (_, i) => `${r}${i + 1}`))
);
const MAX_SEATS = 6;
const HOLD_SECONDS = 300;
const FEE_RATE = 0.05;
const GST_RATE = 0.18;

const inr = (n) => `₹${n.toLocaleString("en-IN")}`;
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const tierOf = (seatId) => TIERS.find((t) => t.rows.includes(seatId[0]));
const seatPrice = (ev, seatId) =>
  ev.price === 0 ? 0 : Math.round((ev.price * tierOf(seatId).mult) / 10) * 10;

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stand-in for GET /api/events/{id}/seats
function takenSeatsFor(ev) {
  if (ev.left === 0) return new Set(ALL_SEATS);
  const available = Math.min(
    ALL_SEATS.length,
    Math.max(Math.min(ev.left, 4), Math.round((ALL_SEATS.length * ev.left) / ev.total))
  );
  const rng = seeded(ev.id * 9973);
  const shuffled = [...ALL_SEATS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return new Set(shuffled.slice(0, ALL_SEATS.length - available));
}

const bookingApi = {
  async create({ eventId, seats }) {
    if (USE_MOCK) {
      await sleep(1300);
      return { bookingId: "BE-" + Math.random().toString(36).slice(2, 8).toUpperCase() };
    }
    const res = await fetch(`${API_BASE}/api/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("bookease_token")}`,
      },
      body: JSON.stringify({ eventId, seats }),
    });
    if (res.status === 401) {
      window.location.href = "/login";
      throw new Error("Please log in to book seats.");
    }
    if (res.status === 409) {
      const err = new Error("Some of those seats were just booked by someone else. Please pick again.");
      err.conflict = true;
      throw err;
    }
    if (!res.ok) throw new Error("Booking failed. Please try again.");
    return res.json(); // { bookingId }
  },
};

/* ---------- helpers ---------- */

function useCountUp(value, ms = 450) {
  const [v, setV] = useState(value);
  const from = useRef(value);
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

const fmtTimer = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function resolveId(prop) {
  if (prop != null) return Number(prop);
  const m = typeof window !== "undefined" && window.location.pathname.match(/events\/(\d+)/);
  return m ? Number(m[1]) : 1;
}

/* ---------- seat map ---------- */

function SeatMap({ ev, taken, picked, onToggle }) {
  return (
    <div className="rounded-[20px] bg-[#15183a] px-4 pb-5 pt-6 text-white ring-1 ring-white/10 sm:px-6">
      <div className="mx-[12%] mb-6 rounded-t-md rounded-b-[50%] bg-[#ffc53d] py-1.5 text-center text-sm font-bold tracking-wide text-[#15183a]">
        Stage
      </div>

      <div className="space-y-4" role="group" aria-label="Seats">
        {TIERS.map((tier) => (
          <div key={tier.name}>
            <div className="mb-2 flex items-center gap-3 text-xs font-semibold text-[#c9cdf3]">
              <span>{tier.name}</span>
              <span className="h-px flex-1 bg-white/10" />
              <span className="text-[#ffc53d]">{ev.price === 0 ? "Free" : inr(seatPrice(ev, tier.rows[0] + "1"))}</span>
            </div>
            <div className="space-y-1.5">
              {tier.rows.map((r) => (
                <div
                  key={r}
                  className="grid items-center gap-1.5 sm:gap-2"
                  style={{ gridTemplateColumns: `1.25rem repeat(${COLS_HALF}, 1fr) 1rem repeat(${COLS_HALF}, 1fr) 1.25rem` }}
                >
                  <span className="text-xs font-bold text-white/40">{r}</span>
                  {Array.from({ length: COLS_HALF * 2 }, (_, i) => {
                    const id = `${r}${i + 1}`;
                    const isTaken = taken.has(id);
                    const on = picked.includes(id);
                    return (
                      <div key={id} className="contents">
                        {i === COLS_HALF && <span aria-hidden />}
                        <button
                          type="button"
                          disabled={isTaken}
                          aria-pressed={on}
                          aria-label={`Seat ${id}, ${tier.name}${isTaken ? ", taken" : `, ${inr(seatPrice(ev, id))}`}`}
                          onClick={() => onToggle(id)}
                          className={[
                            "aspect-square rounded-t-md rounded-b-[3px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white",
                            isTaken
                              ? "cursor-not-allowed bg-[#23264f] opacity-60"
                              : on
                              ? "bk-pop -translate-y-0.5 bg-[#ffc53d]"
                              : "cursor-pointer bg-[#3a3f78] hover:-translate-y-0.5 hover:bg-[#6f74c4]",
                          ].join(" ")}
                        />
                      </div>
                    );
                  })}
                  <span className="text-right text-xs font-bold text-white/40">{r}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#c9cdf3]">
        <span>
          {picked.length === 0
            ? "Tap a seat to select it"
            : `${picked.length} seat${picked.length > 1 ? "s" : ""}: ${[...picked].sort().join(", ")}`}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#3a3f78]" /> Free
          <i className="ml-1.5 inline-block h-2.5 w-2.5 rounded-[3px] border border-[#4a4f8a] bg-[#23264f]" /> Taken
          <i className="ml-1.5 inline-block h-2.5 w-2.5 rounded-[3px] bg-[#ffc53d]" /> Yours
        </span>
      </div>
    </div>
  );
}

/* ---------- small pieces ---------- */

function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/5">
      {items.map((it, i) => (
        <div key={it.q}>
          <button
            type="button"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffc53d]"
          >
            {it.q}
            <span className={`text-[#ffc53d] transition-transform duration-300 ${open === i ? "rotate-45" : ""}`}>+</span>
          </button>
          <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="min-h-0 overflow-hidden">
              <p className="px-5 pb-4 text-white/70">{it.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{label}</p>
      <p className="mt-1 font-bold">{value}</p>
    </div>
  );
}

function Summary({ ev, picked, onRemove, pricing, remaining, status, onConfirm, soldOut }) {
  const total = useCountUp(pricing.total);
  const urgent = remaining <= 60;

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight">Your seats</h2>
        {picked.length > 0 && (
          <span
            className={`bk-fade flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${
              urgent ? "bg-[#ff4d7d]/20 text-[#ff8fae]" : "bg-white/10 text-white/80"
            }`}
          >
            <span className={`h-2 w-2 animate-pulse rounded-full ${urgent ? "bg-[#ff4d7d]" : "bg-[#ffc53d]"}`} />
            Held {fmtTimer(remaining)}
          </span>
        )}
      </div>

      {soldOut ? (
        <p className="mt-4 rounded-2xl border border-dashed border-white/20 p-5 text-center text-white/70">
          This event is sold out.
        </p>
      ) : picked.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-white/20 p-5 text-center text-white/60">
          Pick up to {MAX_SEATS} seats on the map.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {[...picked].sort().map((id) => (
            <li key={id} className="bk-rise flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
              <span className="flex items-center gap-3">
                <span className="grid h-8 w-10 place-items-center rounded-lg bg-[#ffc53d] text-sm font-extrabold text-[#15183a]">{id}</span>
                <span className="text-sm text-white/70">{tierOf(id).name}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="font-bold">{ev.price === 0 ? "Free" : inr(seatPrice(ev, id))}</span>
                <button
                  type="button"
                  onClick={() => onRemove(id)}
                  aria-label={`Remove seat ${id}`}
                  className="grid h-6 w-6 place-items-center rounded-full text-white/60 transition hover:bg-white/20 hover:text-white"
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between text-white/70">
          <dt>Tickets ({picked.length})</dt>
          <dd>{inr(pricing.subtotal)}</dd>
        </div>
        <div className="flex justify-between text-white/70">
          <dt>Convenience fee (5%)</dt>
          <dd>{inr(pricing.fee)}</dd>
        </div>
        <div className="flex justify-between text-white/70">
          <dt>GST on fee (18%)</dt>
          <dd>{inr(pricing.gst)}</dd>
        </div>
        <div className="flex items-end justify-between border-t border-white/10 pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="text-3xl font-extrabold tracking-tight text-[#ffc53d]">
            {ev.price === 0 && picked.length > 0 ? "Free" : inr(total)}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={onConfirm}
        disabled={picked.length === 0 || status === "loading" || soldOut}
        className="group relative mt-5 flex w-full items-center justify-center overflow-hidden rounded-xl bg-[#ffc53d] py-3.5 font-bold text-[#15183a] transition hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/50"
      >
        {status === "loading" ? (
          <span className="flex items-center gap-2">
            <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            Confirming…
          </span>
        ) : soldOut ? (
          "Sold out"
        ) : picked.length === 0 ? (
          "Select seats to continue"
        ) : ev.price === 0 ? (
          "Confirm booking"
        ) : (
          `Pay ${inr(pricing.total)}`
        )}
      </button>
      <p className="mt-3 text-center text-xs text-white/50">Free cancellation up to 48 hours before the event.</p>
    </div>
  );
}

function SuccessModal({ ev, details, booking, onClose }) {
  return (
    <div className="bk-fade fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Booking confirmed">
      <div className="bk-pop relative w-full max-w-md overflow-hidden rounded-3xl bg-white text-[#15183a] shadow-2xl">
        <div className="flex flex-col items-center px-6 pb-5 pt-8 text-center">
          <svg viewBox="0 0 88 88" className="h-20 w-20">
            <circle cx="44" cy="44" r="36" fill="#ecfdf3" stroke="#16a34a" strokeWidth="5" className="bk-draw" style={{ strokeDasharray: 227, strokeDashoffset: 227 }} />
            <path d="M26 45 l12 12 l24 -26" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="bk-draw" style={{ strokeDasharray: 60, strokeDashoffset: 60, animationDelay: "0.4s" }} />
          </svg>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight">You're going!</h2>
          <p className="text-[#4a4f73]">Your booking is confirmed.</p>
        </div>

        {/* ticket stub */}
        <div className="relative mx-5 mb-5 rounded-2xl bg-[#eef1f9] p-5">
          <span className="absolute -left-2.5 top-[58%] h-5 w-5 rounded-full bg-white" />
          <span className="absolute -right-2.5 top-[58%] h-5 w-5 rounded-full bg-white" />
          <p className="text-xs font-bold uppercase tracking-wider text-[#5b3df5]">{ev.category}</p>
          <p className="text-xl font-extrabold leading-tight">{ev.title}</p>
          <p className="mt-1 text-sm text-[#4a4f73]">
            {new Date(ev.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · {details.time} · {ev.venue}, {ev.city}
          </p>
          <div className="my-4 border-t-2 border-dashed border-[#d9deef]" />
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-[#6b7094]">Booking ID</p>
              <p className="font-extrabold">{booking.bookingId}</p>
            </div>
            <div>
              <p className="text-xs text-[#6b7094]">Seats</p>
              <p className="font-extrabold">{booking.seats.join(", ")}</p>
            </div>
            <div>
              <p className="text-xs text-[#6b7094]">Paid</p>
              <p className="font-extrabold">{booking.total === 0 ? "Free" : inr(booking.total)}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-5 pb-6">
          <a href="/my-bookings" className="flex-1 rounded-xl bg-[#5b3df5] py-3 text-center font-bold text-white transition hover:bg-[#4528d6]">
            My bookings
          </a>
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-[#d9deef] py-3 font-bold transition hover:border-[#5b3df5]">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function EventBooking({ eventId }) {
  const ev = useMemo(() => EVENTS.find((e) => e.id === resolveId(eventId)), [eventId]);

  if (!ev) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0d0f2b] px-5 text-center text-white">
        <div>
          <h1 className="text-3xl font-extrabold">Event not found</h1>
          <a href="/events" className="mt-5 inline-block rounded-xl bg-[#ffc53d] px-5 py-3 font-bold text-[#15183a]">Browse events</a>
        </div>
      </div>
    );
  }
  return <Booking ev={ev} details={DETAILS[ev.id]} />;
}

function Booking({ ev, details }) {
  const baseTaken = useMemo(() => takenSeatsFor(ev), [ev]);
  const [justBooked, setJustBooked] = useState([]);
  const taken = useMemo(() => new Set([...baseTaken, ...justBooked]), [baseTaken, justBooked]);

  const [picked, setPicked] = useState([]);
  const [holdEnd, setHoldEnd] = useState(null);
  const [remaining, setRemaining] = useState(HOLD_SECONDS);
  const [status, setStatus] = useState("idle"); // idle | loading
  const [notice, setNotice] = useState(null);
  const [booking, setBooking] = useState(null);
  const [videoOk, setVideoOk] = useState(!!ev.video);

  const soldOut = ev.left === 0;

  // seat hold countdown
  useEffect(() => {
    if (!holdEnd) return;
    const tick = () => {
      const r = Math.max(0, Math.round((holdEnd - Date.now()) / 1000));
      setRemaining(r);
      if (r === 0) {
        setPicked([]);
        setHoldEnd(null);
        setNotice("Your seat hold expired. Please pick your seats again.");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [holdEnd]);

  // auto-hide notices
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  const toggle = (id) => {
    if (taken.has(id) || soldOut) return;
    if (picked.includes(id)) {
      const next = picked.filter((s) => s !== id);
      setPicked(next);
      if (next.length === 0) setHoldEnd(null);
    } else if (picked.length >= MAX_SEATS) {
      setNotice(`You can book up to ${MAX_SEATS} seats at a time.`);
    } else {
      setPicked([...picked, id]);
      if (!holdEnd) {
        setRemaining(HOLD_SECONDS);
        setHoldEnd(Date.now() + HOLD_SECONDS * 1000);
      }
    }
  };

  const pricing = useMemo(() => {
    const subtotal = picked.reduce((sum, id) => sum + seatPrice(ev, id), 0);
    const fee = Math.round(subtotal * FEE_RATE);
    const gst = Math.round(fee * GST_RATE);
    return { subtotal, fee, gst, total: subtotal + fee + gst };
  }, [picked, ev]);

  const confirm = async () => {
    if (!picked.length || status === "loading") return;
    setStatus("loading");
    try {
      const seats = [...picked].sort();
      const res = await bookingApi.create({ eventId: ev.id, seats });
      setBooking({ bookingId: res.bookingId, seats, total: pricing.total });
      setJustBooked((b) => [...b, ...seats]);
      setPicked([]);
      setHoldEnd(null);
    } catch (err) {
      setNotice(err.message);
      if (err.conflict) {
        setPicked([]);
        setHoldEnd(null);
      }
    } finally {
      setStatus("idle");
    }
  };

  const dateLong = new Date(ev.date + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.venue} ${ev.city}`)}`;
  const pct = Math.round(((ev.total - ev.left) / ev.total) * 100);
  const hot = !soldOut && ev.left / ev.total < 0.2;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0d0f2b] pb-28 text-white lg:pb-16">
      <div className="bk-blob pointer-events-none absolute -left-40 top-[28rem] h-[28rem] w-[28rem] rounded-full bg-[#5b3df5]/30 blur-3xl" />
      <div className="bk-blob pointer-events-none absolute -right-40 top-[60rem] h-[28rem] w-[28rem] rounded-full bg-[#d6336c]/20 blur-3xl" style={{ animationDelay: "-7s" }} />

      

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-5">
        <a href="/events" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 transition hover:-translate-x-0.5 hover:text-white">
          ← All events
        </a>
        <div className="bk-rise relative h-[22rem] overflow-hidden rounded-3xl bg-[#15183a] ring-1 ring-white/10 sm:h-[26rem]">
          <div className={`bk-gradient absolute inset-0 bg-gradient-to-br ${ev.gradient}`} />
          {videoOk && (
            <video
              src={ev.video}
              autoPlay={!prefersReducedMotion()}
              muted
              loop
              playsInline
              onError={() => setVideoOk(false)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d26] via-[#0b0d26]/50 to-[#0b0d26]/10" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">{ev.category}</span>
              {hot && (
                <span className="flex items-center gap-2 rounded-full bg-[#ff4d7d]/30 px-3 py-1 text-xs font-bold backdrop-blur-md">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff4d7d]" /> Selling fast
                </span>
              )}
              {soldOut && <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">Sold out</span>}
            </div>
            <p className="mt-3 font-semibold text-[#ffc53d]">{ev.artist}</p>
            <h1 className="text-[clamp(2rem,5vw,3.6rem)] font-extrabold leading-[1.05] tracking-tight">{ev.title}</h1>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/85 sm:text-base">
              <span>{dateLong}</span>
              <span>{details.time}</span>
              <span>{ev.venue}, {ev.city}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="relative mx-auto mt-8 grid max-w-6xl gap-8 px-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          {/* Seats */}
          <section className="bk-rise" style={{ animationDelay: "80ms" }}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight">Select your seats</h2>
              <p className={`text-sm font-semibold ${hot ? "text-[#ff8fae]" : "text-white/60"}`}>
                {soldOut ? "Sold out" : `${ev.left} of ${ev.total} seats left`}
              </p>
            </div>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full transition-all duration-700 ${hot ? "bg-[#ff4d7d]" : "bg-[#ffc53d]"}`} style={{ width: `${pct}%` }} />
            </div>

            {notice && (
              <div role="alert" className="bk-fade mb-4 rounded-xl border border-[#ffc53d]/40 bg-[#ffc53d]/10 px-4 py-3 text-sm font-medium text-[#ffe08a]">
                {notice}
              </div>
            )}

            <SeatMap ev={ev} taken={taken} picked={picked} onToggle={toggle} />
          </section>

          {/* About */}
          <section className="bk-rise" style={{ animationDelay: "140ms" }}>
            <h2 className="text-2xl font-extrabold tracking-tight">About the event</h2>
            <p className="mt-3 text-lg text-white/75">{details.about}</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {details.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm font-medium">
                  <span className="mt-0.5 text-[#ffc53d]">✦</span>
                  {h}
                </li>
              ))}
            </ul>
          </section>

          {/* Performer */}
          <section className="bk-rise" style={{ animationDelay: "200ms" }}>
            <h2 className="text-2xl font-extrabold tracking-tight">The performer</h2>
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br ${ev.gradient} text-2xl font-extrabold`}>
                {ev.artist[0]}
              </div>
              <div>
                <p className="text-lg font-extrabold">{ev.artist}</p>
                <p className="text-white/70">{details.bio}</p>
              </div>
            </div>
          </section>

          {/* Info */}
          <section className="bk-rise" style={{ animationDelay: "260ms" }}>
            <h2 className="text-2xl font-extrabold tracking-tight">Event details</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <InfoItem label="Date" value={new Date(ev.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} />
              <InfoItem label="Show starts" value={details.time} />
              <InfoItem label="Doors open" value={details.doors} />
              <InfoItem label="Duration" value={details.duration} />
              <InfoItem label="Age limit" value={details.age} />
              <InfoItem label="Language" value={details.language} />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/50">Venue</p>
                <p className="font-bold">{ev.venue}, {ev.city}</p>
              </div>
              <a href={mapUrl} target="_blank" rel="noreferrer" className="rounded-xl border border-white/20 px-4 py-2 text-sm font-bold transition hover:border-[#ffc53d] hover:text-[#ffc53d]">
                View on map ↗
              </a>
            </div>
          </section>

          {/* FAQ */}
          <section className="bk-rise" style={{ animationDelay: "320ms" }}>
            <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Good to know</h2>
            <Accordion items={FAQ} />
          </section>
        </div>

        {/* Summary (desktop sticky) */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="bk-rise" style={{ animationDelay: "120ms" }}>
            <Summary
              ev={ev}
              picked={picked}
              onRemove={toggle}
              pricing={pricing}
              remaining={remaining}
              status={status}
              onConfirm={confirm}
              soldOut={soldOut}
            />
          </div>
        </aside>
      </main>

      {/* Mobile bottom bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0f2b]/95 px-5 py-3 backdrop-blur-md transition-transform duration-300 lg:hidden ${
          picked.length > 0 ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="text-xs text-white/60">{picked.length} seat{picked.length === 1 ? "" : "s"} · held {fmtTimer(remaining)}</p>
            <p className="text-xl font-extrabold text-[#ffc53d]">{ev.price === 0 ? "Free" : inr(pricing.total)}</p>
          </div>
          <button
            type="button"
            onClick={confirm}
            disabled={status === "loading"}
            className="rounded-xl bg-[#ffc53d] px-6 py-3 font-bold text-[#15183a] transition active:scale-95 disabled:opacity-60"
          >
            {status === "loading" ? "Confirming…" : ev.price === 0 ? "Confirm" : "Pay now"}
          </button>
        </div>
      </div>

      {booking && <SuccessModal ev={ev} details={details} booking={booking} onClose={() => setBooking(null)} />}

      <style>{`
        @keyframes bk-rise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bk-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes bk-pop { 0% { transform: scale(0.6); } 60% { transform: scale(1.12); } 100% { transform: scale(1); } }
        @keyframes bk-draw { to { stroke-dashoffset: 0; } }
        @keyframes bk-blob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(50px,40px) scale(1.15); } }
        @keyframes bk-gradient { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        .bk-rise { animation: bk-rise 0.55s cubic-bezier(.2,.8,.2,1) both; }
        .bk-fade { animation: bk-fade 0.3s ease-out both; }
        .bk-pop { animation: bk-pop 0.3s ease-out; }
        .bk-draw { animation: bk-draw 0.6s ease-out forwards; }
        .bk-blob { animation: bk-blob 16s ease-in-out infinite; }
        .bk-gradient { background-size: 200% 200%; animation: bk-gradient 8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .bk-blob, .bk-gradient { animation: none; }
          .bk-rise, .bk-fade, .bk-pop { animation-duration: 0.01s; }
        }
      `}</style>
    </div>
  );
}