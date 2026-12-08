import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";

/*
  BookEase – Events page (Tailwind CSS, frontend only)

  Each card has a short artist video:
  - Desktop: hover to play (muted). Move the mouse for a 3D tilt.
  - Phone/tablet: tap the play button. The sound button works after you tap it.
  - If a video can't load, the card falls back to its animated gradient.

  Replace the `video` URLs below with your own short clips (5-15 s, MP4, under ~3 MB each is ideal),
  e.g. put them in public/videos/ and use "/videos/neon-monsoon.mp4".
  The sample links are public placeholder clips, not the real artists.

  Later: replace EVENTS with a fetch to GET /api/events from Spring Boot.
  Suggested event fields: id, title, artist, category, city, venue, date, price, total, left, videoUrl.
*/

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

  // ---- extra test cards ----
  { id: 9, artist: "Ananya Verma", title: "AI & Cloud Bootcamp", category: "Tech", city: "Hyderabad", venue: "HITEX Exhibition Centre", date: "2027-01-30", price: 1999, total: 400, left: 120, video: SAMPLE + "ForBiggerJoyrides.mp4", gradient: "from-[#4776e6] to-[#8e54e9]" },
  { id: 10, artist: "Jaipur Warriors", title: "Kabaddi Fan Night", category: "Sports", city: "Jaipur", venue: "SMS Stadium", date: "2027-02-14", price: 599, total: 600, left: 45, video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: "from-[#f12711] to-[#f5af19]" },
  { id: 11, artist: "Tanvi Kapoor", title: "Roast Night Live", category: "Comedy", city: "Bengaluru", venue: "Chowdiah Memorial Hall", date: "2027-01-18", price: 899, total: 220, left: 180, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#ff0844] to-[#ffb199]" },
  // No video on purpose: tests the gradient fallback
  { id: 12, artist: "Ustad Ilyas Khan", title: "Sufi Soul Evenings", category: "Music", city: "Lucknow", venue: "Open Air Amphitheatre", date: "2027-02-20", price: 1299, total: 350, left: 210, video: "", gradient: "from-[#134e5e] to-[#71b280]" },
  // Broken video link on purpose: tests the error fallback. Also nearly sold out.
  { id: 13, artist: "Parashar Rock Project", title: "Rock the Fort", category: "Music", city: "Chandigarh", venue: "Rock Garden Arena", date: "2027-03-05", price: 1599, total: 700, left: 3, video: "https://example.com/not-a-real-video.mp4", gradient: "from-[#232526] to-[#ff512f]" },
  { id: 14, artist: "Open Source Collective", title: "Hack the Night (24h)", category: "Tech", city: "Ghaziabad", venue: "Tech Park Auditorium", date: "2027-02-27", price: 0, total: 250, left: 100, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#00b09b] to-[#96c93d]" },
];

const CATEGORIES = ["All", "Music", "Comedy", "Tech", "Sports"];

const SORTS = [
  { value: "date", label: "Soonest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "hot", label: "Selling fast" },
];

function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
  };
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- tiny icons ---------- */
const Icon = ({ d, className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <path d={d} />
  </svg>
);
const PLAY = "M8 5v14l11-7z";
const PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";
const SOUND = "M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z";
const MUTE = "M3 10v4h4l5 4V6L7 10H3zm13.6 2 2.4-2.4-1.4-1.4-2.4 2.4-2.4-2.4-1.4 1.4 2.4 2.4-2.4 2.4 1.4 1.4 2.4-2.4 2.4 2.4 1.4-1.4z";

/* ---------- the card ---------- */

function EventCard({ ev, index }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const barRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(!ev.video);

  const { day, month, weekday } = formatDate(ev.date);
  const soldOut = ev.left === 0;
  const pct = Math.round(((ev.total - ev.left) / ev.total) * 100);
  const hot = !soldOut && ev.left / ev.total < 0.2;

  const play = () => {
    const v = videoRef.current;
    if (!v || failed) return;
    const p = v.play();
    if (p && p.then) p.then(() => setPlaying(true)).catch(() => {});
  };
  const pause = (rewind = false) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    if (rewind) v.currentTime = 0;
    setPlaying(false);
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const onEnter = (e) => {
    if (e.pointerType === "mouse") play();
  };
  const onLeave = (e) => {
    if (e.pointerType !== "mouse") return;
    pause(true);
    if (cardRef.current) cardRef.current.style.transform = "";
  };
  const onMove = (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  };
  const onTime = () => {
    const v = videoRef.current;
    if (v && barRef.current && v.duration) {
      barRef.current.style.width = `${(v.currentTime / v.duration) * 100}%`;
    }
  };

  const ctrl =
    "grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md transition hover:scale-110 hover:bg-white hover:text-[#15183a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="bk-rise [perspective:1000px]" style={{ animationDelay: `${index * 70}ms` }}>
      <article
        ref={cardRef}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onPointerMove={onMove}
        className="group relative h-[32rem] overflow-hidden rounded-3xl bg-[#15183a] text-white shadow-xl shadow-black/30 ring-1 ring-white/10 transition-transform duration-200 ease-out will-change-transform"
      >
        {/* Fallback gradient (always behind the video) */}
        <div className={`bk-gradient absolute inset-0 bg-gradient-to-br ${ev.gradient}`} />

        {/* Video */}
        {!failed && (
          <video
            ref={videoRef}
            src={`${ev.video}#t=0.5`}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            onLoadedData={() => setReady(true)}
            onError={() => setFailed(true)}
            onTimeUpdate={onTime}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-105 ${
              ready ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Readability overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d26] via-[#0b0d26]/40 to-transparent" />
        <div className="pointer-events-none absolute inset-0 -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />

        {/* Top row */}
        <div className="absolute inset-x-4 top-4 flex items-start justify-between">
          <div className="flex flex-col items-start gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">{ev.category}</span>
            {playing && (
              <span className="bk-fade flex items-center gap-2 rounded-full bg-black/40 px-3 py-1 text-xs font-bold backdrop-blur-md">
                <span className="flex h-3 items-end gap-[2px]" aria-hidden>
                  <i className="bk-eq w-[3px] rounded-sm bg-[#ffc53d]" />
                  <i className="bk-eq w-[3px] rounded-sm bg-[#ffc53d]" style={{ animationDelay: "0.2s" }} />
                  <i className="bk-eq w-[3px] rounded-sm bg-[#ffc53d]" style={{ animationDelay: "0.4s" }} />
                </span>
                Preview
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-white px-3 py-2 text-center leading-none text-[#15183a] shadow-lg">
            <div className="text-2xl font-extrabold">{day}</div>
            <div className="mt-0.5 text-[11px] font-bold tracking-wider text-[#5b3df5]">{month}</div>
            <div className="mt-0.5 text-[10px] text-[#6b7094]">{weekday}</div>
          </div>
        </div>

        {/* Video controls */}
        {!failed && (
          <div className="absolute right-4 top-28 flex flex-col gap-2 transition-opacity duration-300 md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
            <button type="button" className={ctrl} onClick={() => (playing ? pause() : play())} aria-label={playing ? "Pause preview" : "Play preview"}>
              <Icon d={playing ? PAUSE : PLAY} />
            </button>
            <button type="button" className={ctrl} onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
              <Icon d={muted ? MUTE : SOUND} />
            </button>
          </div>
        )}

        {/* Bottom info */}
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="text-sm font-semibold text-[#ffc53d]">{ev.artist}</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <h3 className="text-2xl font-extrabold leading-tight tracking-tight">{ev.title}</h3>
            <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-sm font-bold backdrop-blur-md">
              {ev.price === 0 ? "Free" : `₹${ev.price.toLocaleString("en-IN")}`}
            </span>
          </div>

          {/* Reveals on hover/focus on desktop, always open on touch */}
          <div className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-500 ease-out md:grid-rows-[0fr] md:focus-within:grid-rows-[1fr] md:group-hover:grid-rows-[1fr]">
            <div className="min-h-0 overflow-hidden">
              <p className="mt-2 flex items-center gap-1.5 text-sm text-white/80">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                  <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
                </svg>
                {ev.venue}, {ev.city}
              </p>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20" role="img" aria-label={`${ev.left} of ${ev.total} seats left`}>
                <div className={`h-full rounded-full ${hot ? "bg-[#ff4d7d]" : "bg-[#ffc53d]"}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-xs font-semibold">
                {hot && <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff4d7d]" />}
                {soldOut ? "Sold out" : hot ? `Only ${ev.left} seats left` : `${ev.left} of ${ev.total} seats left`}
              </p>

              {soldOut ? (
                <button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-xl bg-white/20 py-3 font-bold text-white/70">
                  Sold out
                </button>
              ) : (
                <Link
                  to={`/events/${ev.id}`}
                  className="group/btn mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffc53d] py-3 font-bold text-[#15183a] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Book seats
                  <span className="transition-transform group-hover/btn:translate-x-1">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Video progress */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
          <div ref={barRef} className="h-full w-0 bg-[#ffc53d]" />
        </div>
      </article>
    </div>
  );
}

/* ---------- the page ---------- */

export default function Events() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("date");

  const counts = useMemo(() => {
    const c = { All: EVENTS.length };
    EVENTS.forEach((e) => (c[e.category] = (c[e.category] || 0) + 1));
    return c;
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = EVENTS.filter((e) => {
      const okCat = category === "All" || e.category === category;
      const okQ =
        !q ||
        [e.title, e.artist, e.city, e.venue].some((s) => s.toLowerCase().includes(q));
      return okCat && okQ;
    });
    const by = {
      date: (a, b) => a.date.localeCompare(b.date),
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      hot: (a, b) => a.left / a.total - b.left / b.total,
    }[sort];
    return [...list].sort(by);
  }, [query, category, sort]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#ffffff] text-black">
      {/* Background glow */}
      <div className="bk-blob pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#5b3df5]/40 blur-3xl" />
      <div className="bk-blob pointer-events-none absolute -right-40 top-96 h-[28rem] w-[28rem] rounded-full bg-[#d6336c]/25 blur-3xl" style={{ animationDelay: "-7s" }} />

      {/* Heading + controls */}
      <section className="relative mx-auto max-w-6xl px-5 pb-6 pt-8">
        <h1 className="text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold leading-[1.05] tracking-tight">
          Find your next{" "}
          <span className="bk-text bg-gradient-to-r from-[#ffc53d] via-[#ff4d7d] to-[#8f7bff] bg-clip-text text-transparent">
            live moment
          </span>
        </h1>
        <p className="mt-4 max-w-xl text-lg text-black/70">
          Hover a card to watch the artist in action, then grab your seats.
        </p>

        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-black/50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <label htmlFor="ev-search" className="sr-only">Search events</label>
            <input
              id="ev-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artist, event, venue or city"
              className="w-full rounded-2xl border border-white/15 bg-black/10 py-3 pl-12 pr-4 text-[15px] text-black outline-none backdrop-blur-md transition placeholder:text-black/45 focus:border-[#ffc53d] focus:ring-4 focus:ring-[#ffc53d]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="ev-sort" className="sr-only">Sort events</label>
            <select
              id="ev-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-2xl border border-white/15 bg-[#1a1d45] px-4 py-3 text-sm font-semibold text-white outline-none focus:border-[#ffc53d]"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffc53d] ${
                category === c
                  ? "border-[#ffc53d] bg-[#ffc53d] text-[#15183a]"
                  : "border-black/20 text-black/80 hover:border-white/50 "
              }`}
            >
              {c} <span className="opacity-60">{counts[c] ?? 0}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Grid */}
      <main className="relative mx-auto max-w-6xl px-5 pb-20">
        <p className="mb-5 text-sm text-black/60" aria-live="polite">
          Showing {results.length} event{results.length === 1 ? "" : "s"}
        </p>

        {results.length === 0 ? (
          <div className="bk-fade rounded-3xl border border-dashed border-white/20 bg-white/5 p-12 text-center">
            <p className="text-xl font-bold">No events found</p>
            <p className="mt-1 text-white/60">Try a different search or category.</p>
            <button
              type="button"
              onClick={() => { setQuery(""); setCategory("All"); }}
              className="mt-5 rounded-xl bg-[#ffc53d] px-5 py-2.5 font-bold text-[#15183a] transition hover:bg-white"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((ev, i) => (
              <EventCard key={ev.id} ev={ev} index={i} />
            ))}
          </div>
        )}
      </main>

      <style>{`
        @keyframes bk-rise { from { opacity: 0; transform: translateY(28px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes bk-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes bk-eq { 0%,100% { height: 25%; } 50% { height: 100%; } }
        @keyframes bk-blob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(50px,40px) scale(1.15); } }
        @keyframes bk-gradient { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        .bk-rise { animation: bk-rise 0.6s cubic-bezier(.2,.8,.2,1) both; }
        .bk-fade { animation: bk-fade 0.3s ease-out both; }
        .bk-eq { display: block; height: 25%; animation: bk-eq 0.9s ease-in-out infinite; }
        .bk-blob { animation: bk-blob 16s ease-in-out infinite; }
        .bk-gradient { background-size: 200% 200%; animation: bk-gradient 8s ease-in-out infinite; }
        .bk-text { background-size: 200% 200%; animation: bk-gradient 6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .bk-blob, .bk-gradient, .bk-text, .bk-eq { animation: none; }
          .bk-rise, .bk-fade { animation-duration: 0.01s; }
        }
      `}</style>
    </div>
  );
}