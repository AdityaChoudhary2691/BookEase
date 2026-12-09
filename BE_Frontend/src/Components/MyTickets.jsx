import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  ANIM_CSS, GRADIENTS, inr, dateParts, fmtTime, daysFromNow, daysUntil, todayISO,
  tierPrice, tierOfSeat, seeded, useCountUp, useToast,
} from "./shared";

/*
  BookEase – Attendee: my booked tickets (Tailwind, frontend only)

  Route: /my-bookings

  Dummy data below. The QR codes are a fake pattern (not scannable) so there is no extra install.
  To use real, scannable QR codes later:
      npm install qrcode.react
      import { QRCodeSVG } from "qrcode.react";
      <QRCodeSVG value={booking.qrToken} size={240} />
  Let Spring Boot create the qrToken (e.g. a signed JWT or a random UUID stored with the booking)
  and verify it when the ticket is scanned at the gate.

  Spring Boot later:
    GET  /api/bookings/me                 -> list of the logged-in user's bookings
    POST /api/bookings/{id}/cancel        -> cancel (allow only up to 48 hours before the event)
*/

/* ---------- dummy bookings ---------- */

const EV = {
  neon: { eventId: 1, title: "Neon Monsoon Live", artist: "Neon Monsoon", category: "Music", venue: "JLN Stadium", city: "Delhi", time: "19:30", doors: "18:30", price: 2499, gradient: GRADIENTS[0].cls },
  mic: { eventId: 2, title: "Open Mic Finals", artist: "Kabir Anand", category: "Comedy", venue: "Kingdom of Dreams", city: "Gurugram", time: "20:00", doors: "19:15", price: 799, gradient: GRADIENTS[1].cls },
  strings: { eventId: 5, title: "Strings & Sunsets", artist: "The Raga Collective", category: "Music", venue: "Amer Fort Lawns", city: "Jaipur", time: "18:00", doors: "17:15", price: 2999, gradient: GRADIENTS[4].cls },
  indie: { eventId: 7, title: "Indie Night Vol. 4", artist: "Zoya & The Loops", category: "Music", venue: "Sector 62 Hub", city: "Noida", time: "19:00", doors: "18:30", price: 0, gradient: GRADIENTS[6].cls },
  pulse: { eventId: 3, title: "Midnight Pulse", artist: "DJ Aurora", category: "Music", venue: "NCPA Open Air", city: "Mumbai", time: "21:00", doors: "20:00", price: 1799, gradient: GRADIENTS[2].cls },
  marathon: { eventId: 6, title: "Half Marathon Expo", artist: "Delhi Runners Club", category: "Sports", venue: "Pragati Maidan", city: "Delhi", time: "06:00", doors: "05:00", price: 299, gradient: GRADIENTS[5].cls },
  roast: { eventId: 11, title: "Roast Night Live", artist: "Tanvi Kapoor", category: "Comedy", venue: "Chowdiah Memorial Hall", city: "Bengaluru", time: "20:00", doors: "19:15", price: 899, gradient: GRADIENTS[7].cls },
};

const mk = (id, key, days, seats, status, bookedAgo) => {
  const e = EV[key];
  const items = seats.map((seat) => {
    const t = tierOfSeat(seat);
    return { seat, tier: t.name, price: tierPrice(e.price, t.mult) };
  });
  const subtotal = items.reduce((n, i) => n + i.price, 0);
  const fee = Math.round(subtotal * 0.05);
  const gst = Math.round(fee * 0.18);
  return { id, ...e, date: daysFromNow(days), items, subtotal, fee, gst, total: subtotal + fee + gst, status, bookedOn: daysFromNow(-bookedAgo) };
};

const SEED = () => [
  mk("BE-7K2M9Q", "neon", 12, ["C3", "C4"], "confirmed", 5),
  mk("BE-4TQ8ZD", "indie", 1, ["F2"], "confirmed", 3),
  mk("BE-9XN3LC", "mic", 4, ["D5", "D6", "D7"], "confirmed", 2),
  mk("BE-2HV6RA", "strings", 46, ["A5", "A6"], "confirmed", 1),
  mk("BE-5JD1WE", "pulse", -20, ["B3", "B4"], "confirmed", 30),
  mk("BE-8MC7PB", "marathon", -40, ["G10", "G11", "G12"], "confirmed", 55),
  mk("BE-3FG5YU", "roast", 25, ["E8", "E9"], "cancelled", 8),
];

const stateOf = (b) => (b.status === "cancelled" ? "cancelled" : b.date < todayISO() ? "past" : "upcoming");

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

/* ---------- dummy QR (fake pattern, not scannable) ---------- */

function DummyQR({ value, className = "" }) {
  const N = 25;
  const d = useMemo(() => {
    let h = 7;
    for (const c of value) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rng = seeded(h);
    const g = Array.from({ length: N }, () => Array(N).fill(false));
    const inFinder = (x, y) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y)) g[y][x] = rng() > 0.52;
    const finder = (ox, oy) => {
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          const edge = x === 0 || y === 0 || x === 6 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          g[oy + y][ox + x] = edge || core;
        }
    };
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    let path = "";
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x]) path += `M${x + 2} ${y + 2}h1v1h-1z`;
    return path;
  }, [value]);

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${N + 4} ${N + 4}`} shapeRendering="crispEdges" className={className} role="img" aria-label="Ticket QR code">
      <rect width={N + 4} height={N + 4} fill="#fff" />
      <path d={d} fill="#15183a" />
    </svg>
  );
}

/* ---------- pieces ---------- */

function Stat({ label, value, money, accent, delay }) {
  const n = useCountUp(value);
  return (
    <div className="bk-rise rounded-2xl border border-[#d9deef] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${delay}ms` }}>
      <span className={`mb-3 block h-1.5 w-10 rounded-full ${accent}`} />
      <p className="text-3xl font-extrabold tracking-tight">{money ? inr(n) : n}</p>
      <p className="mt-1 text-sm font-medium text-[#4a4f73]">{label}</p>
    </div>
  );
}

function countdown(date) {
  const d = daysUntil(date);
  return d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
}

function TicketCard({ b, index, onOpen }) {
  const st = stateOf(b);
  const { day, month, weekday } = dateParts(b.date);
  const active = st === "upcoming";
  const qrValue = `${b.id}|${b.items.map((i) => i.seat).join(",")}`;

  return (
    <article
      className="bk-rise group relative flex flex-col overflow-hidden rounded-2xl border border-[#d9deef] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:flex-row"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      {/* date stub */}
      <div className={`relative flex shrink-0 items-center justify-center gap-3 px-5 py-4 text-white sm:w-28 sm:flex-col sm:gap-0 sm:border-r-2 sm:border-dashed sm:border-white/55 ${active ? "bg-[#5b3df5]" : "bg-[#8a8fb0]"}`}>
        <span className="absolute -right-2 -top-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
        <span className="absolute -bottom-2 -right-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
        <span className="text-4xl font-extrabold leading-none">{day}</span>
        <span className="font-bold sm:mt-1">{month}</span>
        <span className="text-xs opacity-85">{weekday}</span>
      </div>

      {/* details */}
      <div className="flex-1 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#5b3df5]">{b.category}</span>
          {active && <span className="rounded-full bg-[#ffc53d]/30 px-2.5 py-0.5 text-xs font-bold text-[#7a5600]">{countdown(b.date)}</span>}
          {st === "past" && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500">Attended</span>}
          {st === "cancelled" && <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600">Cancelled</span>}
        </div>
        <h3 className="mt-1 text-xl font-extrabold tracking-tight">{b.title}</h3>
        <p className="text-sm text-[#4a4f73]">{b.artist}</p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-[#6b7094]">When</dt>
            <dd className="font-semibold">{fmtTime(b.time)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6b7094]">Where</dt>
            <dd className="font-semibold">{b.venue}, {b.city}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6b7094]">Seats</dt>
            <dd className="mt-0.5 flex flex-wrap gap-1.5">
              {b.items.map((i) => (
                <span key={i.seat} className="rounded-md bg-[#eef1f9] px-2 py-0.5 text-xs font-extrabold">{i.seat}</span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6b7094]">Paid</dt>
            <dd className="font-semibold">{b.total === 0 ? "Free" : inr(b.total)}</dd>
          </div>
        </dl>
      </div>

      {/* QR strip */}
      <div className="relative flex items-center gap-4 border-t-2 border-dashed border-[#d9deef] p-4 sm:w-52 sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0">
        <span className="absolute -left-2 -top-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
        <span className="absolute -bottom-2 -left-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
        <button type="button" onClick={() => onOpen(b)} aria-label={`Open ticket QR for ${b.title}`}
          className="relative shrink-0 overflow-hidden rounded-xl border border-[#d9deef] bg-white p-1.5 transition duration-300 hover:scale-105 hover:border-[#5b3df5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5]">
          <DummyQR value={qrValue} className={`h-20 w-20 ${active ? "" : "opacity-40 grayscale"}`} />
          {active && <span className="bk-scan absolute inset-x-1.5 h-0.5 bg-[#5b3df5]/70 shadow-[0_0_8px_#5b3df5]" />}
        </button>
        <div className="flex-1 sm:flex-none sm:text-center">
          <p className="font-mono text-xs font-bold text-[#6b7094]">{b.id}</p>
          <button type="button" onClick={() => onOpen(b)} className="mt-1 rounded-[10px] bg-[#5b3df5] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#4528d6] active:scale-95">
            {active ? "View ticket" : "Details"}
          </button>
        </div>
      </div>
    </article>
  );
}

function TicketModal({ b, onClose, onCancel }) {
  const st = stateOf(b);
  const active = st === "upcoming";
  const days = daysUntil(b.date);
  const canCancel = active && days >= 2;
  const [confirming, setConfirming] = useState(false);
  const qrRef = useRef(null);
  const { long } = dateParts(b.date);
  const qrValue = `${b.id}|${b.items.map((i) => i.seat).join(",")}`;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${b.id}-ticket-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bk-fade fixed inset-0 z-50 grid place-items-center bg-[#15183a]/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Ticket for ${b.title}`} onClick={onClose}>
      <div className="bk-pop relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* header */}
        <div className={`bk-gradient relative bg-gradient-to-br ${b.gradient} p-6 pb-10 text-white`}>
          <button type="button" onClick={onClose} aria-label="Close ticket" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/25 transition hover:bg-black/45">✕</button>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">{b.category}</span>
          <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">{b.title}</h2>
          <p className="text-white/85">{b.artist}</p>
        </div>

        {/* QR */}
        <div className="-mt-6 px-6">
          <div className="relative mx-auto w-fit rounded-2xl border border-[#d9deef] bg-white p-3 shadow-lg">
            <div ref={qrRef} className="relative overflow-hidden">
              <DummyQR value={qrValue} className={`h-52 w-52 ${active ? "" : "opacity-30 grayscale"}`} />
              {active && <span className="bk-scan absolute inset-x-0 h-0.5 bg-[#5b3df5]/80 shadow-[0_0_14px_#5b3df5]" />}
            </div>
            {!active && (
              <span className="absolute inset-0 grid place-items-center">
                <span className="-rotate-12 rounded-lg border-4 border-current px-4 py-1 text-2xl font-extrabold uppercase tracking-wider text-slate-500">
                  {st === "cancelled" ? "Cancelled" : "Used"}
                </span>
              </span>
            )}
          </div>
          <p className="mt-3 text-center font-mono text-sm font-bold tracking-wider">{b.id}</p>
          <p className="text-center text-xs text-[#6b7094]">
            {active ? `Show this at the gate. Admits ${b.items.length} ${b.items.length === 1 ? "person" : "people"}.` : st === "cancelled" ? "This booking was cancelled." : "This ticket has been used."}
          </p>
        </div>

        {/* details */}
        <div className="space-y-5 p-6">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Date", long],
              ["Show starts", fmtTime(b.time)],
              ["Doors open", fmtTime(b.doors)],
              ["Venue", `${b.venue}, ${b.city}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-[#eef1f9] p-3">
                <dt className="text-xs text-[#6b7094]">{k}</dt>
                <dd className="mt-0.5 font-bold">{v}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="mb-2 text-sm font-bold">Your seats</p>
            <ul className="divide-y divide-[#eef1f9] rounded-xl border border-[#d9deef]">
              {b.items.map((i) => (
                <li key={i.seat} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-3">
                    <span className="grid h-7 w-10 place-items-center rounded-md bg-[#ffc53d] text-xs font-extrabold text-[#15183a]">{i.seat}</span>
                    <span className="text-[#4a4f73]">{i.tier}</span>
                  </span>
                  <span className="font-bold">{b.price === 0 ? "Free" : inr(i.price)}</span>
                </li>
              ))}
            </ul>
          </div>

          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#4a4f73]"><dt>Tickets</dt><dd>{inr(b.subtotal)}</dd></div>
            <div className="flex justify-between text-[#4a4f73]"><dt>Convenience fee</dt><dd>{inr(b.fee)}</dd></div>
            <div className="flex justify-between text-[#4a4f73]"><dt>GST on fee</dt><dd>{inr(b.gst)}</dd></div>
            <div className="flex justify-between border-t border-[#eef1f9] pt-2 text-base font-extrabold"><dt>Total paid</dt><dd>{b.total === 0 ? "Free" : inr(b.total)}</dd></div>
          </dl>
          <p className="text-xs text-[#6b7094]">Booked on {dateParts(b.bookedOn).long}</p>

          {/* actions */}
          {confirming ? (
            <div className="bk-fade rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <p className="font-bold text-rose-700">Cancel this booking?</p>
              <p className="mt-1 text-sm text-rose-700/80">
                {b.subtotal > 0 ? `You'll get ${inr(b.subtotal)} back in 5 to 7 days. The convenience fee isn't refunded.` : "This free booking will be released for others."}
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-xl border border-rose-200 bg-white py-2.5 font-bold transition hover:border-rose-400">Keep it</button>
                <button type="button" onClick={() => onCancel(b.id)} className="flex-1 rounded-xl bg-rose-600 py-2.5 font-bold text-white transition hover:bg-rose-700 active:scale-95">Yes, cancel</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {active && (
                <button type="button" onClick={downloadQR} className="flex-1 rounded-xl bg-[#5b3df5] py-3 font-bold text-white transition hover:bg-[#4528d6] active:scale-95">Download QR</button>
              )}
              <Link to={`/events/${b.eventId}`} className="flex-1 rounded-xl border border-[#d9deef] py-3 text-center font-bold transition hover:border-[#5b3df5]">Event page</Link>
              {active && (
                <button type="button" disabled={!canCancel} onClick={() => setConfirming(true)}
                  className="w-full rounded-xl py-2 text-sm font-semibold text-rose-600 transition hover:text-rose-800 disabled:cursor-not-allowed disabled:text-[#9a9fbf]">
                  {canCancel ? "Cancel booking" : "Cancellation closed (less than 48 hours to go)"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function MyTickets() {
  const [bookings, setBookings] = useState(SEED);
  const [tab, setTab] = useState("upcoming");
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useToast();

  const groups = useMemo(() => {
    const g = { upcoming: [], past: [], cancelled: [] };
    bookings.forEach((b) => g[stateOf(b)].push(b));
    g.upcoming.sort((a, b) => a.date.localeCompare(b.date));
    g.past.sort((a, b) => b.date.localeCompare(a.date));
    return g;
  }, [bookings]);

  const stats = useMemo(() => {
    const valid = bookings.filter((b) => b.status !== "cancelled");
    return {
      seats: groups.upcoming.reduce((n, b) => n + b.items.length, 0),
      events: valid.length,
      spent: valid.reduce((n, b) => n + b.total, 0),
    };
  }, [bookings, groups.upcoming]);

  const cancel = (id) => {
    setBookings((list) => list.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b)));
    setOpen(null);
    setToast("Booking cancelled.");
  };

  const shown = groups[tab];
  const current = open ? bookings.find((b) => b.id === open) : null;

  return (
    <div className="min-h-screen bg-[#eef1f9] text-[#15183a]">
      <div className="mx-auto max-w-5xl px-5 pb-20 pt-8">
        <div className="bk-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.05] tracking-tight">Your tickets</h1>
            <p className="mt-2 max-w-md text-[#4a4f73]">Open a ticket to show its QR at the gate.</p>
          </div>
          <Link to="/events" className="group inline-flex items-center gap-2 rounded-xl bg-[#5b3df5] px-5 py-3 font-bold text-white shadow-lg shadow-[#5b3df5]/25 transition hover:-translate-y-0.5 hover:bg-[#4528d6] active:scale-95">
            Browse events <span className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          <Stat label="Upcoming seats" value={stats.seats} accent="bg-[#5b3df5]" delay={0} />
          <Stat label="Bookings made" value={stats.events} accent="bg-[#ffc53d]" delay={70} />
          <Stat label="Total spent" value={stats.spent} money accent="bg-[#d6336c]" delay={140} />
        </div>

        <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Filter tickets">
          {TABS.map((t) => (
            <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5] ${
                tab === t.key ? "border-[#15183a] bg-[#15183a] text-white" : "border-[#d9deef] bg-white hover:border-[#5b3df5]"
              }`}>
              {t.label} <span className="opacity-60">{groups[t.key].length}</span>
            </button>
          ))}
        </div>

        <div key={tab} className="mt-6 space-y-5">
          {shown.length === 0 ? (
            <div className="bk-fade rounded-3xl border border-dashed border-[#c5cbe3] bg-white p-12 text-center">
              <p className="text-xl font-extrabold">Nothing here yet</p>
              <p className="mt-1 text-[#4a4f73]">{tab === "upcoming" ? "Book seats for an event and your ticket will appear here." : `No ${tab} tickets.`}</p>
              <Link to="/events" className="mt-5 inline-block rounded-xl bg-[#5b3df5] px-5 py-2.5 font-bold text-white transition hover:bg-[#4528d6]">Find an event</Link>
            </div>
          ) : (
            shown.map((b, i) => <TicketCard key={b.id} b={b} index={i} onOpen={(x) => setOpen(x.id)} />)
          )}
        </div>
      </div>

      {current && <TicketModal key={current.id} b={current} onClose={() => setOpen(null)} onCancel={cancel} />}

      {toast && (
        <div role="status" className="bk-toast fixed bottom-6 left-1/2 z-[60] rounded-full bg-[#15183a] px-5 py-3 text-sm font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <style>{ANIM_CSS}</style>
    </div>
  );
}
