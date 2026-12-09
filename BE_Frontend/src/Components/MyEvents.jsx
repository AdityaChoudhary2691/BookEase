import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ANIM_CSS, inr, dateParts, fmtTime, daysUntil, statusOf, useCountUp, useToast,
  loadEvents, upsertEvent, removeEvent, nextId,
} from "./shared";

/*
  BookEase – Organizer: my posted events (Tailwind, frontend only)

  Route: /organizer/events
  Actions: Edit (opens the edit form), Pause/Resume, Publish a draft, Duplicate, Delete.
  Data comes from the dummy store in ./shared (localStorage).

  Spring Boot later:
    GET    /api/organizer/events            -> list (include "booked" count per event)
    PATCH  /api/events/{id}/status          -> pause / resume / publish   body { status }
    POST   /api/events/{id}/duplicate
    DELETE /api/events/{id}                 -> reject with 409 if tickets are already sold
*/

const TABS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "paused", label: "Paused" },
  { key: "draft", label: "Drafts" },
  { key: "ended", label: "Ended" },
];

const BADGES = {
  live: { label: "Live", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500 animate-pulse" },
  soldout: { label: "Sold out", cls: "bg-[#ffc53d]/30 text-[#7a5600]", dot: "bg-[#ffb800]" },
  paused: { label: "Paused", cls: "bg-orange-50 text-orange-700", dot: "bg-orange-400" },
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
  ended: { label: "Ended", cls: "bg-slate-100 text-slate-500", dot: "bg-slate-400" },
};

const booked = (ev) => ev.total - ev.left;

/* ---------- pieces ---------- */

function Stat({ label, value, money, accent, delay }) {
  const n = useCountUp(value);
  return (
    <div className="bk-rise rounded-2xl border border-[#d9deef] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${delay}ms` }}>
      <span className={`mb-3 block h-1.5 w-10 rounded-full ${accent}`} />
      <p className="text-6xl font-extrabold tracking-tight">{money ? inr(n) : n.toLocaleString("en-IN")}</p>
      <p className="mt-1 text-xl font-medium text-[#4a4f73]">{label}</p>
    </div>
  );
}

function EventRow({ ev, index, removing, onPause, onPublish, onDuplicate, onDelete }) {
  const status = statusOf(ev);
  const badge = BADGES[status];
  const { day, month, weekday } = dateParts(ev.date);
  const sold = booked(ev);
  const pct = ev.total ? Math.round((sold / ev.total) * 100) : 0;
  const hot = pct >= 80 && status !== "ended";
  const inactive = status === "draft" || status === "ended" || status === "paused";
  const until = ev.date ? daysUntil(ev.date) : null;
  const when = status === "ended" || until === null ? "" : until === 0 ? "Today" : until === 1 ? "Tomorrow" : `In ${until} days`;

  return (
    <div className={`grid transition-all duration-300 ${removing ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"}`}>
      <div className="min-h-0 overflow-hidden">
        <article
          className="bk-rise group flex flex-col overflow-hidden rounded-2xl border border-[#d9deef] bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:flex-row"
          style={{ animationDelay: `${index * 60}ms` }}
        >
          {/* date stub */}
          <div className={`relative flex shrink-0 items-center justify-center gap-3 px-5 py-4 text-white transition-colors sm:w-24 sm:flex-col sm:gap-0 sm:border-r-2 sm:border-dashed sm:border-white/55 ${inactive ? "bg-[#8a8fb0]" : "bg-[#5b3df5]"}`}>
            <span className="absolute -right-2 -top-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
            <span className="absolute -bottom-2 -right-2 hidden h-4 w-4 rounded-full bg-[#eef1f9] sm:block" />
            <span className="text-3xl font-extrabold leading-none">{day}</span>
            <span className="font-bold sm:mt-1">{month}</span>
            <span className="text-xs opacity-85">{weekday}</span>
          </div>

          {/* body */}
          <div className="flex flex-1 flex-col gap-4 p-5 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-m font-bold text-[#5b3df5]">{ev.category}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-m font-bold ${badge.cls}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                  {badge.label}
                </span>
                {when && <span className="text-m font-bold text-[#6b7094]">{when}</span>}
              </div>
              <h3 className="mt-1 truncate text-2xl font-extrabold tracking-tight">{ev.title}</h3>
              <p className="truncate text-m text-[#4a4f73] font-bold">
                {ev.artist} · {ev.venue || "Venue TBD"}{ev.city ? `, ${ev.city}` : ""}{ev.time ? ` · ${fmtTime(ev.time)}` : ""}
              </p>

              <div className="mt-3 max-w-md">
                <div className="h-1.5 overflow-hidden rounded-full bg-[#eef1f9]" role="img" aria-label={`${sold} of ${ev.total} seats booked`}>
                  <div className={`h-full rounded-full transition-all duration-700 ${hot ? "bg-[#d6336c]" : "bg-[#5b3df5]"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 text-s font-semibold text-[#4a4f73]">
                  <span className={hot ? "text-[#d6336c]" : ""}>{sold} of {ev.total} seats booked</span>
                  <span>{ev.price === 0 ? "Free event" : `${inr(sold * ev.price)} from tickets`}</span>
                </div>
              </div>
            </div>

            {/* actions */}
            <div className="flex flex-wrap items-center gap-2 lg:w-56 lg:justify-end">
              <Link to={`/organizer/events/${ev.id}/edit`} className="rounded-[10px] bg-[#5b3df5] px-4 py-2 text-xl font-bold text-white transition hover:bg-[#4528d6] active:scale-95">
                Edit
              </Link>
              {status === "draft" && (
                <button type="button" onClick={() => onPublish(ev)} className="rounded-[10px] bg-[#ffc53d] px-4 py-2 text-xl font-bold text-[#15183a] transition hover:bg-[#ffb800] active:scale-95">
                  Publish
                </button>
              )}
              {(status === "live" || status === "paused" || status === "soldout") && (
                <button type="button" onClick={() => onPause(ev)} className="rounded-[10px] border border-[#d9deef] px-4 py-2 text-xl font-bold transition hover:border-[#5b3df5] active:scale-95">
                  {ev.status === "paused" ? "Resume" : "Pause"}
                </button>
              )}
              {(status === "live" || status === "soldout") && (
                <Link to={`/events/${ev.id}`} className="px-2 py-2 text-m font-bold text-[#5b3df5] hover:underline">View page ↗</Link>
              )}
              <button type="button" onClick={() => onDuplicate(ev)} className="px-2 py-2 text-m font-semibold text-[#4a4f73] transition hover:text-[#5b3df5]">Duplicate</button>
              <button type="button" onClick={() => onDelete(ev)} className="px-2 py-2 text-m font-semibold text-rose-600 transition hover:text-rose-800">Delete</button>
            </div>
          </div>
        </article>
        <div className="h-4" />
      </div>
    </div>
  );
}

function ConfirmDelete({ ev, onCancel, onConfirm, onPause }) {
  const sold = booked(ev);
  const blocked = sold > 0 && statusOf(ev) !== "ended";
  return (
    <div className="bk-fade fixed inset-0 z-50 grid place-items-center bg-[#15183a]/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="bk-pop w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-extrabold tracking-tight">{blocked ? "This event has bookings" : "Delete this event?"}</h2>
        <p className="mt-2 text-[#4a4f73]">
          {blocked
            ? `${sold} seat${sold === 1 ? " is" : "s are"} already booked for "${ev.title}". It can't be deleted, but you can pause it so no one else can book.`
            : `"${ev.title}" will be removed for good. This can't be undone.`}
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-[#d9deef] py-3 font-bold transition hover:border-[#5b3df5]">Keep it</button>
          {blocked ? (
            ev.status !== "paused" && (
              <button type="button" onClick={onPause} className="flex-1 rounded-xl bg-[#5b3df5] py-3 font-bold text-white transition hover:bg-[#4528d6]">Pause event</button>
            )
          ) : (
            <button type="button" onClick={onConfirm} className="flex-1 rounded-xl bg-rose-600 py-3 font-bold text-white transition hover:bg-rose-700 active:scale-95">Delete</button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function MyEvents() {
  const [events, setEvents] = useState(() => loadEvents());
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [confirmEv, setConfirmEv] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [toast, setToast] = useToast();

  const save = (ev) => {
    upsertEvent(ev);
    setEvents((list) => list.map((e) => (e.id === ev.id ? ev : e)));
  };

  const onPause = (ev) => {
    const status = ev.status === "paused" ? "live" : "paused";
    save({ ...ev, status });
    setToast(status === "paused" ? "Event paused. Attendees can't book it right now." : "Event is live again.");
    setConfirmEv(null);
  };

  const onPublish = (ev) => {
    const complete = ev.date && ev.venue && ev.city && ev.artist && ev.about && ev.bio && (ev.highlights || []).length;
    if (!complete) return setToast("Finish the details first. Tap Edit to complete this draft.");
    save({ ...ev, status: "live" });
    setToast("Published! Your event is live.");
  };

  const onDuplicate = (ev) => {
    const copy = { ...ev, id: nextId(), title: `${ev.title} (copy)`, status: "draft", left: ev.total };
    upsertEvent(copy);
    setEvents((list) => [copy, ...list]);
    setToast("Duplicated as a draft.");
  };

  const onDelete = (ev) => setConfirmEv(ev);

  const confirmDelete = () => {
    const ev = confirmEv;
    setConfirmEv(null);
    setRemovingId(ev.id);
    setTimeout(() => {
      removeEvent(ev.id);
      setEvents((list) => list.filter((e) => e.id !== ev.id));
      setRemovingId(null);
      setToast("Event deleted.");
    }, 320);
  };

  const withStatus = useMemo(() => events.map((e) => ({ ev: e, s: statusOf(e) })), [events]);

  const counts = useMemo(() => {
    const c = { all: events.length, live: 0, paused: 0, draft: 0, ended: 0 };
    withStatus.forEach(({ s }) => {
      if (s === "live" || s === "soldout") c.live++;
      else if (s in c) c[s]++;
    });
    return c;
  }, [withStatus, events.length]);

  const stats = useMemo(() => {
    const sold = events.reduce((n, e) => n + booked(e), 0);
    const sales = events.reduce((n, e) => n + booked(e) * e.price, 0);
    return { total: events.length, live: counts.live, sold, sales };
  }, [events, counts.live]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withStatus
      .filter(({ ev, s }) => {
        const okTab = tab === "all" || (tab === "live" ? s === "live" || s === "soldout" : s === tab);
        const okQ = !q || [ev.title, ev.artist, ev.city, ev.venue].some((x) => (x || "").toLowerCase().includes(q));
        return okTab && okQ;
      })
      .sort((a, b) => {
        const rank = (s) => (s === "ended" ? 2 : s === "draft" ? 1 : 0);
        return rank(a.s) - rank(b.s) || (a.s === "ended" ? b.ev.date.localeCompare(a.ev.date) : (a.ev.date || "9").localeCompare(b.ev.date || "9"));
      })
      .map(({ ev }) => ev);
  }, [withStatus, tab, query]);

  return (
    <div className="min-h-screen bg-[#eef1f9] text-[#15183a]">
      <div className="mx-auto max-w-[125rem] px-5 pb-20 pt-8">
        {/* header */}
        <div className="bk-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.05] tracking-tight">Your events</h1>
            <p className="mt-2 max-w-md text-[#4a4f73]">See how your shows are selling, and update them any time.</p>
          </div>
          <Link to="/organizer/events/new" className="group inline-flex items-center gap-2 rounded-xl bg-[#5b3df5] px-5 py-3 font-bold text-white shadow-lg shadow-[#5b3df5]/25 transition hover:-translate-y-0.5 hover:bg-[#4528d6] active:scale-95">
            <span className="text-4xl leading-none transition-transform duration-300 group-hover:rotate-90">+</span> Post new event
          </Link>
        </div>

        {/* stats */}
        <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-2">
          <Stat className="" label="Total events" value={stats.total} accent="bg-[#5b3df5]" delay={0} />
          <Stat label="Live right now" value={stats.live} accent="bg-emerald-500" delay={70} />
          <Stat label="Tickets sold" value={stats.sold} accent="bg-[#ffc53d]" delay={140} />
          <Stat label="Ticket sales" value={stats.sales} money accent="bg-[#d6336c]" delay={210} />
        </div>

        {/* controls */}
        <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter events">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-full border px-4 py-1.5 text-xl font-semibold transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5] ${
                  tab === t.key ? "border-[#15183a] bg-[#15183a] text-white" : "border-[#d9deef] bg-white hover:border-[#5b3df5]"
                }`}
              >
                {t.label} <span className="opacity-60">{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-xs">
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9a9fbf]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
            </svg>
            <label htmlFor="my-search" className="sr-only">Search your events</label>
            <input id="my-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your events"
              className="w-full rounded-2xl border border-[#d9deef] bg-white py-2.5 pl-12 pr-4 text-[15px] outline-none transition placeholder:text-[#9a9fbf] focus:border-[#5b3df5] focus:ring-4 focus:ring-[#5b3df5]/20" />
          </div>
        </div>

        {/* list */}
        <div className="mt-6">
          {list.length === 0 ? (
            <div className="bk-fade rounded-3xl border border-dashed border-[#c5cbe3] bg-white p-12 text-center">
              <p className="text-xl font-extrabold">{events.length === 0 ? "No events yet" : "No events match"}</p>
              <p className="mt-1 text-[#4a4f73]">{events.length === 0 ? "Post your first event and it will show up here." : "Try another filter or search."}</p>
              <Link to="/organizer/events/new" className="mt-5 inline-block rounded-xl bg-[#5b3df5] px-5 py-2.5 font-bold text-white transition hover:bg-[#4528d6]">Post an event</Link>
            </div>
          ) : (
            list.map((ev, i) => (
              <EventRow key={ev.id} ev={ev} index={i} removing={removingId === ev.id}
                onPause={onPause} onPublish={onPublish} onDuplicate={onDuplicate} onDelete={onDelete} />
            ))
          )}
        </div>
      </div>

      {confirmEv && <ConfirmDelete ev={confirmEv} onCancel={() => setConfirmEv(null)} onConfirm={confirmDelete} onPause={() => onPause(confirmEv)} />}

      {toast && (
        <div role="status" className="bk-toast fixed bottom-6 left-1/2 z-50 max-w-[90vw] rounded-full bg-[#15183a] px-5 py-3 text-sm font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <style>{ANIM_CSS}</style>
    </div>
  );
}
