import { useMemo, useState } from "react";
import { Link } from "react-router";

/*
  BookEase – Home page (Tailwind CSS version)
  - Works with Tailwind v3 and v4. No extra plugins or config needed.
  - Links are plain <a href>. Swap them for <Link to="..."> if you use react-router-dom.
  - EVENTS is sample data. Later, replace it with a fetch to GET /api/events in a useEffect.
*/

const EVENTS = [
  { id: 1, artist: "Neon Monsoon", title: "Neon Monsoon Live", category: "Music", city: "Delhi", venue: "JLN Stadium", date: "2026-12-20", price: 2499, total: 500, left: 86,  gradient: "from-[#5b3df5] to-[#d6336c]" },
  { id: 2, artist: "Kabir Anand", title: "Open Mic Finals", category: "Comedy", city: "Gurugram", venue: "Kingdom of Dreams", date: "2026-12-12", price: 799, total: 200, left: 14,  gradient: "from-[#ff7a18] to-[#af002d]" },
  { id: 3, artist: "DJ Aurora", title: "Midnight Pulse", category: "Music", city: "Mumbai", venue: "NCPA Open Air", date: "2026-12-27", price: 1799, total: 300, left: 52,  gradient: "from-[#00c6ff] to-[#5b3df5]" },
  { id: 4, artist: "Dr. Meera Rao", title: "DevSummit India 2027", category: "Tech", city: "Bengaluru", venue: "BIEC", date: "2027-01-16", price: 1499, total: 800, left: 412, gradient: "from-[#11998e] to-[#38ef7d]" },
  { id: 5, artist: "The Raga Collective", title: "Strings & Sunsets", category: "Music", city: "Jaipur", venue: "Amer Fort Lawns", date: "2027-01-23", price: 2999, total: 250, left: 9, gradient: "from-[#f7971e] to-[#ffd200]" },
  { id: 6, artist: "Delhi Runners Club", title: "Half Marathon Expo", category: "Sports", city: "Delhi", venue: "Pragati Maidan", date: "2027-01-09", price: 299, total: 1000, left: 640,  gradient: "from-[#ee0979] to-[#ff6a00]" },
  { id: 7, artist: "Zoya & The Loops", title: "Indie Night Vol. 4", category: "Music", city: "Noida", venue: "Sector 62 Hub", date: "2026-12-15", price: 0, total: 150, left: 71,  gradient: "from-[#8e2de2] to-[#4a00e0]" },
  { id: 8, artist: "Rohan Mehta", title: "The Laugh Factory Tour", category: "Comedy", city: "Pune", venue: "Hard Rock Café", date: "2027-02-06", price: 999, total: 180, left: 0, gradient: "from-[#2193b0] to-[#6dd5ed]" },
];

const CATEGORIES = ["All", "Music", "Comedy", "Tech", "Sports"];

const STEPS = [
  { title: "Find an event", text: "Search by name or city, or filter by category." },
  { title: "Pick your seats", text: "See what's still open before you commit." },
  { title: "Confirm and go", text: "Your booking stays in your account, ready to manage." },
];

const ROWS = ["A", "B", "C", "D", "E"];
const COLS = 10;
const TAKEN = new Set(["A3","A4","A7","B1","B2","B6","B7","B8","C5","C6","D2","D3","D9","D10","E4","E5","E6"]);

function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }),
    weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
  };
}

const btnBase =
  "inline-flex items-center justify-center rounded-[10px] font-bold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5]";
const btnPrimary = `${btnBase} bg-[#5b3df5] text-white hover:bg-[#4528d6]`;

function SeatPreview() {
  const [picked, setPicked] = useState(["C3", "C4"]);
  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((s) => s !== id) : [...p, id]));

  return (
    <div className="rounded-[20px] bg-[#15183a] px-6 pb-5 pt-6 text-white" aria-label="Seat selection preview">
      <div className="mx-[12%] mb-5 rounded-t-md rounded-b-[50%] bg-[#ffc53d] py-1.5 text-center text-sm font-bold tracking-wide text-[#15183a]">
        Stage
      </div>

      <div className="grid grid-cols-10 gap-2" role="group" aria-label="Seats">
        {ROWS.map((r) =>
          Array.from({ length: COLS }, (_, i) => {
            const id = `${r}${i + 1}`;
            const taken = TAKEN.has(id);
            const on = picked.includes(id);
            return (
              <button
                key={id}
                type="button"
                disabled={taken}
                aria-pressed={on}
                aria-label={`Seat ${id}${taken ? ", taken" : ""}`}
                onClick={() => toggle(id)}
                className={[
                  "aspect-square rounded-t-md rounded-b-[3px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white",
                  taken
                    ? "cursor-not-allowed bg-[#23264f] opacity-60"
                    : on
                    ? "-translate-y-0.5 bg-[#ffc53d]"
                    : "cursor-pointer bg-[#3a3f78] hover:bg-[#6f74c4]",
                ].join(" ")}
              />
            );
          })
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#c9cdf3]">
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

function EventCard({ ev }) {
  const { day, month, weekday } = formatDate(ev.date);
  const pct = Math.round(((ev.total - ev.left) / ev.total) * 100);
  const almostFull = ev.left / ev.total < 0.2;

  return (
    <article className="grid grid-cols-[88px_1fr] overflow-hidden rounded-2xl border border-[#d9deef] bg-white">
      {/* Stub */}
      <div className="relative flex flex-col items-center justify-center border-r-2 border-dashed border-white/55 bg-[#5b3df5] px-2 py-4 text-white">
        <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#eef1f9]" />
        <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full bg-[#eef1f9]" />
        <span className="text-4xl font-extrabold leading-none">{day}</span>
        <span className="mt-1 font-bold">{month}</span>
        <span className="text-xs opacity-85">{weekday}</span>
      </div>

      {/* Body */}
      <div className="flex flex-col p-5">
        <span className="text-sm font-bold text-[#5b3df5]">{ev.category}</span>
        <h3 className="mb-1 mt-0.5 text-xl font-extrabold leading-tight tracking-tight">{ev.title}</h3>
        <p className="mb-3.5 text-[15px] text-[#4a4f73]">{ev.venue}, {ev.city}</p>

        <div
          className="h-1.5 overflow-hidden rounded-full bg-[#eef1f9]"
          role="img"
          aria-label={`${ev.left} of ${ev.total} seats left`}
        >
          <div
            className={`h-full rounded-full ${almostFull ? "bg-[#d6336c]" : "bg-[#5b3df5]"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className={`mb-3.5 mt-1.5 text-sm ${almostFull ? "font-bold text-[#d6336c]" : "text-[#4a4f73]"}`}>
          {almostFull ? `Only ${ev.left} seats left` : `${ev.left} of ${ev.total} seats left`}
        </p>

        <div className="mt-auto flex items-center justify-between">
          <strong className="text-xl font-extrabold">
            {ev.price === 0 ? "Free" : `₹${ev.price.toLocaleString("en-IN")}`}
          </strong>
          <a href={`/events/${ev.id}`} className={`${btnPrimary} px-4 py-2 text-sm`}>
            Book seats
          </a>
        </div>
      </div>
    </article>
  );
}



export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EVENTS.filter((e) => {
      const matchCat = category === "All" || e.category === category;
      const matchQ =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [query, category]);

  return <>
     
    <div className="m-5 min-h-screen bg-[#eef1f9] leading-normal text-[#15183a]">
     

      {/* Hero */}
      <section className=" grid items-center gap-8 px-5 pb-14 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-10">
        <div>
          <h1 className="text-[clamp(2.4rem,5.5vw,4.2rem)] font-extrabold leading-[1.05] tracking-tight">
            Pick the event.<br />Pick your seat.
          </h1>
          <p className="mb-7 mt-5 max-w-xl text-lg text-[#4a4f73]">
            See what's coming up, check which seats are still open, and book in a few taps.
          </p>

          <form
            role="search"
            className="flex max-w-xl flex-col gap-2 rounded-2xl border border-[#d9deef] bg-white p-2 focus-within:border-[#5b3df5] focus-within:ring-4 focus-within:ring-[#5b3df5]/20 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <label htmlFor="search" className="sr-only">Search events</label>
            <input
              id="search"
              type="search"
              placeholder="Search by event, venue or city"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-medium text-[#15183a] placeholder:text-[#8a8fb0] focus:outline-none"
            />
            <button type="submit" className={`${btnPrimary} px-5 py-3`}>Search events</button>
          </form>
        </div>

        <SeatPreview />
      </section>

      {/* Events */}
      <section id="events" className=" px-5 pb-10 pt-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-extrabold tracking-tight">Upcoming events</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`rounded-full border px-4 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5] ${
                  category === c
                    ? "border-[#15183a] bg-[#15183a] text-white"
                    : "border-[#d9deef] bg-white hover:border-[#5b3df5]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9deef] bg-white p-8 text-center">
            <p className="mb-4 text-[#4a4f73]">
              No events match "{query}" in {category === "All" ? "any category" : category}.
            </p>
            <button
              type="button"
              onClick={() => { setQuery(""); setCategory("All"); }}
              className={`${btnPrimary} px-4 py-2 text-sm`}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(330px,1fr))]">
            {results.map((ev) => <EventCard key={ev.id} ev={ev} />)}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className=" px-5 pb-10 pt-8">
        <h2 className="text-3xl font-extrabold tracking-tight">How booking works</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-[#d9deef] bg-white p-6">
              <span className="mb-3 grid h-[34px] w-[34px] place-items-center rounded-full bg-[#ffc53d] font-extrabold">
                {i + 1}
              </span>
              <h3 className="mb-1 text-lg font-extrabold tracking-tight">{s.title}</h3>
              <p className="text-[#4a4f73]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Organizer CTA */}
      <section className=" mt-6 flex w-[calc(100%-2.5rem)]  flex-wrap items-center justify-between gap-6 rounded-[20px] bg-[#15183a] p-8 text-white">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Running an event?</h2>
          <p className="mt-2 max-w-lg text-[#c9cdf3]">
            Add your event and venue, set the seats, and track reservations from one place.
          </p>
        </div>
        <Link to="/login" className={`${btnBase} bg-[#ffc53d] px-5 py-3 text-[#15183a] hover:bg-[#ffb800]`}>
          Create an organizer account
        </Link>
      </section>

      <footer className="flex  flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-[#4a4f73]">
        <span>© {new Date().getFullYear()} BookEase</span>
        <span className="flex gap-5">
          <a href="/events" className="hover:text-[#5b3df5]">Events</a>
          <a href="/login" className="hover:text-[#5b3df5]">Log in</a>
          <a href="/register" className="hover:text-[#5b3df5]">Sign up</a>
        </span>
      </footer>
    </div>
  );
  </>
}