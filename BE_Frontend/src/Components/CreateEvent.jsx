import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ANIM_CSS, CATEGORIES, GRADIENTS, TIERS, tierPrice, inr, todayISO, daysUntil,
  fmtTime, dateParts, sleep, useCountUp, getEvent, upsertEvent, nextId,
} from "./shared";

/*
  BookEase – Organizer: post a new event / edit an event (Tailwind, frontend only)

  Routes (add both to App.jsx, same component):
    /organizer/events/new          -> create
    /organizer/events/:id/edit     -> edit (loads the event from the dummy store)

  Data is saved with upsertEvent() from ./shared (localStorage for now).
  Spring Boot later:  POST /api/events  (create),  PUT /api/events/{id}  (update)
  Video upload later: multipart POST /api/events/{id}/video  (links are saved right now).
*/

const STEPS = [
  { title: "The basics", sub: "Who and what" },
  { title: "When & where", sub: "Date, time, venue" },
  { title: "The story", sub: "Tell people why" },
  { title: "Media & tickets", sub: "Video, price, seats" },
];

const CATEGORY_INFO = {
  Music: "Gigs and DJ sets",
  Comedy: "Stand-up and shows",
  Tech: "Talks and workshops",
  Sports: "Matches and runs",
};
const LANGS = ["English", "Hindi", "Urdu", "Punjabi", "Tamil", "Bengali"];
const AGES = ["All ages", "16+", "18+"];
const DURATIONS = ["1 hr", "1 hr 30 min", "2 hrs", "2 hrs 30 min", "3 hrs", "4 hrs", "6 hrs", "8 hrs", "24 hrs"];
const SUGGEST = ["Food stalls", "Meet and greet", "Live band", "Free parking", "Merch stalls", "Q&A session"];
const MAX_HIGHLIGHTS = 3;

/* ---------- form helpers ---------- */

const blankForm = () => ({
  title: "", artist: "", category: "Music", languages: ["English"], age: "All ages",
  date: "", time: "19:00", doors: "18:00", duration: "3 hrs", city: "", venue: "",
  about: "", bio: "", highlights: [],
  video: "", gradient: GRADIENTS[0].cls, isFree: false, price: "", total: "200",
});

const toForm = (ev) => ({
  title: ev.title, artist: ev.artist, category: ev.category,
  languages: ev.language ? ev.language.split(", ") : [], age: ev.age,
  date: ev.date, time: ev.time, doors: ev.doors, duration: ev.duration, city: ev.city, venue: ev.venue,
  about: ev.about, bio: ev.bio, highlights: ev.highlights || [],
  video: ev.video || "", gradient: ev.gradient, isFree: ev.price === 0, price: ev.price ? String(ev.price) : "",
  total: String(ev.total),
});

const toEvent = (f, existing, status, id) => {
  const total = Math.max(1, parseInt(f.total, 10) || 1);
  const booked = existing ? existing.total - existing.left : 0;
  return {
    id, title: f.title.trim(), artist: f.artist.trim(), category: f.category,
    city: f.city.trim(), venue: f.venue.trim(), date: f.date, time: f.time, doors: f.doors,
    duration: f.duration, age: f.age, language: f.languages.join(", "),
    about: f.about.trim(), bio: f.bio.trim(), highlights: f.highlights,
    video: f.video.trim(), gradient: f.gradient,
    price: f.isFree ? 0 : Number(f.price) || 0, total, left: Math.max(0, total - booked), status,
  };
};

function validate(step, f, ctx) {
  const e = {};
  if (step === 0) {
    if (f.title.trim().length < 3) e.title = "Add a title (3+ characters)";
    if (!f.artist.trim()) e.artist = "Who is performing or hosting?";
    if (f.languages.length === 0) e.languages = "Pick at least one";
  }
  if (step === 1) {
    if (!f.date) e.date = "Pick a date";
    else if (f.date < todayISO() && !(ctx.editing && ctx.existing.date === f.date)) e.date = "That date has passed";
    if (!f.time) e.time = "Set the start time";
    if (!f.doors) e.doors = "Set when doors open";
    else if (f.time && f.doors > f.time) e.doors = "Doors must open before the show";
    if (!f.city.trim()) e.city = "Which city?";
    if (!f.venue.trim()) e.venue = "Where is it happening?";
  }
  if (step === 2) {
    if (f.about.trim().length < 20) e.about = "Write at least 20 characters";
    if (f.bio.trim().length < 10) e.bio = "Add a short bio (10+ characters)";
    if (f.highlights.length === 0) e.highlights = "Add at least one highlight";
  }
  if (step === 3) {
    const total = parseInt(f.total, 10);
    const booked = ctx.existing ? ctx.existing.total - ctx.existing.left : 0;
    if (!total || total < 1) e.total = "Enter the number of seats";
    else if (total > 5000) e.total = "Max 5,000 seats";
    else if (total < booked) e.total = `${booked} seats are already booked`;
    if (!f.isFree && !(Number(f.price) > 0)) e.price = "Enter a ticket price or mark it free";
  }
  return e;
}

/* ---------- small UI pieces ---------- */

const inputCls = (err) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-[#15183a] outline-none transition placeholder:text-[#9a9fbf] focus:ring-4 ${
    err ? "border-rose-500 focus:ring-rose-500/20" : "border-[#d9deef] focus:border-[#5b3df5] focus:ring-[#5b3df5]/20"
  }`;

function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-sm font-semibold text-[#15183a]">
        {label}
        {hint && <span className="text-xs font-normal text-[#6b7094]">{hint}</span>}
      </span>
      {children}
      {error && <span className="bk-fade mt-1 block text-xs font-medium text-rose-600">{error}</span>}
    </label>
  );
}

const GroupLabel = ({ children, error }) => (
  <p className="mb-1.5 text-sm font-semibold text-[#15183a]">
    {children}
    {error && <span className="bk-fade ml-2 text-xs font-medium text-rose-600">{error}</span>}
  </p>
);

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5] ${
      active ? "border-[#15183a] bg-[#15183a] text-white" : "border-[#d9deef] bg-white hover:border-[#5b3df5]"
    }`}
  >
    {children}
  </button>
);

function Stepper({ step, max, onGo }) {
  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={s.title} className="flex flex-1 items-center gap-2 last:flex-none">
            <button
              type="button"
              disabled={i > max}
              onClick={() => onGo(i)}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-3 rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5] disabled:cursor-not-allowed"
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold transition-all duration-300 ${
                  done ? "bg-[#16a34a] text-white" : current ? "scale-110 bg-[#5b3df5] text-white shadow-lg shadow-[#5b3df5]/30" : "bg-[#eef1f9] text-[#6b7094]"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className="hidden lg:block">
                <span className={`block text-sm font-bold ${current ? "text-[#15183a]" : "text-[#6b7094]"}`}>{s.title}</span>
                <span className="block text-xs text-[#6b7094]">{s.sub}</span>
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <span className="relative h-0.5 flex-1 overflow-hidden rounded bg-[#d9deef]">
                <span className="absolute inset-y-0 left-0 bg-[#5b3df5] transition-all duration-500" style={{ width: done ? "100%" : "0%" }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function PreviewCard({ f, videoSrc }) {
  const { day, month, weekday } = dateParts(f.date);
  const total = parseInt(f.total, 10) || 0;
  return (
    <article className="relative h-[27rem] overflow-hidden rounded-3xl bg-[#15183a] text-white shadow-xl shadow-[#15183a]/20 ring-1 ring-black/5">
      <div className={`bk-gradient absolute inset-0 bg-gradient-to-br ${f.gradient}`} />
      {videoSrc && (
        <video
          key={videoSrc}
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
          onError={(e) => (e.currentTarget.style.display = "none")}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d26] via-[#0b0d26]/40 to-transparent" />

      <div className="absolute inset-x-4 top-4 flex items-start justify-between">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">{f.category}</span>
        <div className="rounded-2xl bg-white px-3 py-2 text-center leading-none text-[#15183a] shadow-lg">
          <div className="text-2xl font-extrabold">{day}</div>
          <div className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5b3df5]">{month}</div>
          <div className="mt-0.5 text-[10px] text-[#6b7094]">{weekday || "—"}</div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-sm font-semibold text-[#ffc53d]">{f.artist || "Performer name"}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h3 className="text-2xl font-extrabold leading-tight tracking-tight">{f.title || "Your event title"}</h3>
          <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-sm font-bold backdrop-blur-md">
            {f.isFree ? "Free" : f.price ? inr(f.price) : "₹ —"}
          </span>
        </div>
        <p className="mt-2 text-sm text-white/80">{f.venue || "Venue"}, {f.city || "City"}</p>
        <div className="mt-3 h-1.5 rounded-full bg-white/20" />
        <p className="mt-1.5 text-xs font-semibold">{total ? `${total} of ${total} seats left` : "Seats"}</p>
        <div className="mt-3 rounded-xl bg-[#ffc53d] py-3 text-center font-bold text-[#15183a]">Book seats →</div>
      </div>
    </article>
  );
}

function DoneOverlay({ title, subtitle, primary, secondary }) {
  return (
    <div className="bk-fade fixed inset-0 z-50 grid place-items-center bg-[#15183a]/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="bk-pop relative w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl">
        <div className="relative mx-auto grid h-28 w-28 place-items-center">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="bk-burst absolute h-2 w-2 rounded-full" style={{ "--a": `${i * 30}deg`, background: i % 2 ? "#ffc53d" : "#5b3df5", animationDelay: "0.35s" }} />
          ))}
          <svg viewBox="0 0 88 88" className="h-24 w-24">
            <circle cx="44" cy="44" r="36" fill="#ecfdf3" stroke="#16a34a" strokeWidth="5" className="bk-draw" style={{ strokeDasharray: 227, strokeDashoffset: 227 }} />
            <path d="M26 45 l12 12 l24 -26" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="bk-draw" style={{ strokeDasharray: 60, strokeDashoffset: 60, animationDelay: "0.45s" }} />
          </svg>
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight">{title}</h2>
        <p className="mt-1 text-[#4a4f73]">{subtitle}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link to={primary.to} className="rounded-xl bg-[#5b3df5] py-3 font-bold text-white transition hover:bg-[#4528d6]">{primary.label}</Link>
          {secondary && (
            <button type="button" onClick={secondary.onClick} className="rounded-xl border border-[#d9deef] py-3 font-bold transition hover:border-[#5b3df5]">
              {secondary.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function CreateEvent() {
  const { id } = useParams();
  const editing = id !== undefined;
  const existing = useMemo(() => (editing ? getEvent(id) : null), [editing, id]);

  if (editing && !existing) {
    return (
      <div className="grid min-h-[70vh] place-items-center bg-[#eef1f9] px-5 text-center text-[#15183a]">
        <div>
          <h1 className="text-3xl font-extrabold">Event not found</h1>
          <Link to="/organizer/events" className="mt-5 inline-block rounded-xl bg-[#5b3df5] px-5 py-3 font-bold text-white">Back to my events</Link>
        </div>
      </div>
    );
  }
  return <EventForm key={id ?? "new"} existing={existing} />;
}

function EventForm({ existing }) {
  const editing = !!existing;
  const isDraft = editing && existing.status === "draft";
  const canDraft = !editing || isDraft;
  const ctx = { editing, existing };

  const [f, setF] = useState(() => (existing ? toForm(existing) : blankForm()));
  const [step, setStep] = useState(0);
  const [max, setMax] = useState(editing ? STEPS.length - 1 : 0);
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  const [hl, setHl] = useState("");
  const [localVideo, setLocalVideo] = useState(null);
  const [localName, setLocalName] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => () => localVideo && URL.revokeObjectURL(localVideo), [localVideo]);

  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const toggleLang = (l) =>
    set("languages", f.languages.includes(l) ? f.languages.filter((x) => x !== l) : [...f.languages, l]);

  const addHighlight = (text) => {
    const t = text.trim();
    if (!t || f.highlights.includes(t) || f.highlights.length >= MAX_HIGHLIGHTS) return;
    set("highlights", [...f.highlights, t.slice(0, 40)]);
    setHl("");
  };

  const onFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) return setErrors((e) => ({ ...e, video: "Please choose a video file (MP4)." }));
    if (file.size > 15 * 1024 * 1024) return setErrors((e) => ({ ...e, video: "Keep the clip under 15 MB." }));
    setLocalVideo(URL.createObjectURL(file));
    setLocalName(file.name);
    setErrors((e) => ({ ...e, video: undefined }));
  };
  const clearVideo = () => {
    setLocalVideo(null);
    setLocalName("");
    set("video", "");
  };
  const videoSrc = localVideo || f.video.trim();

  const flashError = () => {
    setShake(true);
    setTimeout(() => setShake(false), 550);
  };

  const next = () => {
    const errs = validate(step, f, ctx);
    setErrors(errs);
    if (Object.keys(errs).length) return flashError();
    const n = step + 1;
    setStep(n);
    setMax((m) => Math.max(m, n));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (mode) => {
    if (saving) return;
    let errs = {};
    let firstBad = -1;
    if (mode === "draft") {
      if (f.title.trim().length < 3) { errs = { title: "Give your draft a title first" }; firstBad = 0; }
    } else {
      for (let s = 0; s < STEPS.length; s++) {
        const e = validate(s, f, ctx);
        if (Object.keys(e).length) { errs = { ...errs, ...e }; if (firstBad < 0) firstBad = s; }
      }
    }
    if (firstBad >= 0) {
      setErrors(errs);
      setStep(firstBad);
      setMax((m) => Math.max(m, firstBad));
      return flashError();
    }
    setSaving(true);
    await sleep(900);
    const status = mode === "draft" ? "draft" : mode === "publish" ? "live" : existing.status;
    const ev = toEvent(f, existing, status, editing ? existing.id : nextId());
    upsertEvent(ev);
    setSaving(false);
    setDone({ mode, ev });
  };

  const primaryMode = editing && !isDraft ? "update" : "publish";
  const primaryLabel = primaryMode === "update" ? "Save changes" : "Publish event";

  const basePrice = f.isFree ? 0 : Number(f.price) || 0;
  const totalSeats = parseInt(f.total, 10) || 0;
  const potential = useCountUp(Math.round(basePrice * 1.05 * totalSeats));
  const until = f.date ? daysUntil(f.date) : null;

  return (
    <div className="min-h-screen bg-[#eef1f9] text-[#15183a]">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8">
        <Link to="/organizer/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4a4f73] transition hover:-translate-x-0.5 hover:text-[#5b3df5]">
          ← My events
        </Link>
        <div className="bk-rise mb-8 mt-3">
          <h1 className="text-[clamp(2rem,4.5vw,3.2rem)] font-extrabold leading-[1.05] tracking-tight">
            {editing ? "Edit your event" : "Post a new event"}
          </h1>
          <p className="mt-2 max-w-xl text-[#4a4f73]">
            {editing ? "Update the details and your event page changes right away." : "Four quick steps. Watch your event card take shape on the right."}
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          {/* Form */}
          <section>
            <div className="mb-5 rounded-2xl border border-[#d9deef] bg-white px-5 py-4">
              <Stepper step={step} max={max} onGo={setStep} />
            </div>

            <div className={`rounded-3xl border border-[#d9deef] bg-white p-6 sm:p-8 ${shake ? "bk-shake" : ""}`}>
              <div key={step} className="bk-slide">
                <h2 className="text-2xl font-extrabold tracking-tight">{STEPS[step].title}</h2>
                <p className="mb-6 mt-1 text-[#4a4f73]">{STEPS[step].sub}</p>

                {/* STEP 1 */}
                {step === 0 && (
                  <div className="grid gap-5">
                    <Field label="Event title" error={errors.title}>
                      <input className={inputCls(errors.title)} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Neon Monsoon Live" maxLength={60} />
                    </Field>
                    <Field label="Performer or host" error={errors.artist}>
                      <input className={inputCls(errors.artist)} value={f.artist} onChange={(e) => set("artist", e.target.value)} placeholder="Artist, band or organisation" maxLength={50} />
                    </Field>

                    <div>
                      <GroupLabel>Category</GroupLabel>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {CATEGORIES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-pressed={f.category === c}
                            onClick={() => set("category", c)}
                            className={`rounded-2xl border-2 p-3 text-left transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5] ${
                              f.category === c ? "border-[#5b3df5] bg-[#5b3df5]/5 shadow-md shadow-[#5b3df5]/10" : "border-[#d9deef] hover:border-[#5b3df5]/50"
                            }`}
                          >
                            <span className={`mb-2 block h-1.5 w-8 rounded-full transition-all ${f.category === c ? "w-12 bg-[#5b3df5]" : "bg-[#d9deef]"}`} />
                            <span className="block font-bold">{c}</span>
                            <span className="block text-xs text-[#6b7094]">{CATEGORY_INFO[c]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <GroupLabel error={errors.languages}>Language</GroupLabel>
                      <div className="flex flex-wrap gap-2">
                        {LANGS.map((l) => (
                          <Chip key={l} active={f.languages.includes(l)} onClick={() => toggleLang(l)}>{l}</Chip>
                        ))}
                      </div>
                    </div>

                    <div>
                      <GroupLabel>Age limit</GroupLabel>
                      <div className="relative grid max-w-sm grid-cols-3 rounded-xl bg-[#eef1f9] p-1">
                        <span
                          aria-hidden
                          className="absolute inset-y-1 left-1 w-[calc(33.333%-4px)] rounded-lg bg-white shadow transition-transform duration-300 ease-out"
                          style={{ transform: `translateX(${AGES.indexOf(f.age) * 100}%)` }}
                        />
                        {AGES.map((a) => (
                          <button key={a} type="button" aria-pressed={f.age === a} onClick={() => set("age", a)}
                            className={`relative z-10 rounded-lg py-2 text-sm font-bold ${f.age === a ? "text-[#5b3df5]" : "text-[#4a4f73]"}`}>
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {step === 1 && (
                  <div className="grid gap-5">
                    <div className="grid gap-5 sm:grid-cols-3">
                      <Field label="Date" error={errors.date} hint={until === null ? "" : until === 0 ? "Today" : until === 1 ? "Tomorrow" : until > 1 ? `In ${until} days` : ""}>
                        <input type="date" min={editing ? undefined : todayISO()} className={inputCls(errors.date)} value={f.date} onChange={(e) => set("date", e.target.value)} />
                      </Field>
                      <Field label="Doors open" error={errors.doors}>
                        <input type="time" className={inputCls(errors.doors)} value={f.doors} onChange={(e) => set("doors", e.target.value)} />
                      </Field>
                      <Field label="Show starts" error={errors.time}>
                        <input type="time" className={inputCls(errors.time)} value={f.time} onChange={(e) => set("time", e.target.value)} />
                      </Field>
                    </div>

                    <div>
                      <GroupLabel>Duration</GroupLabel>
                      <div className="flex flex-wrap gap-2">
                        {DURATIONS.map((d) => (
                          <Chip key={d} active={f.duration === d} onClick={() => set("duration", d)}>{d}</Chip>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="City" error={errors.city}>
                        <input className={inputCls(errors.city)} value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="e.g. Delhi" />
                      </Field>
                      <Field label="Venue" error={errors.venue}>
                        <input className={inputCls(errors.venue)} value={f.venue} onChange={(e) => set("venue", e.target.value)} placeholder="e.g. JLN Stadium" />
                      </Field>
                    </div>
                  </div>
                )}

                {/* STEP 3 */}
                {step === 2 && (
                  <div className="grid gap-5">
                    <Field label="About the event" hint={`${f.about.length}/240`} error={errors.about}>
                      <textarea rows={4} maxLength={240} className={`${inputCls(errors.about)} resize-none`} value={f.about} onChange={(e) => set("about", e.target.value)} placeholder="What will people experience? Keep it short and exciting." />
                    </Field>
                    <Field label="About the performer" hint={`${f.bio.length}/200`} error={errors.bio}>
                      <textarea rows={3} maxLength={200} className={`${inputCls(errors.bio)} resize-none`} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Who are they, and what are they known for?" />
                    </Field>

                    <div>
                      <GroupLabel error={errors.highlights}>Highlights <span className="font-normal text-[#6b7094]">({f.highlights.length}/{MAX_HIGHLIGHTS})</span></GroupLabel>
                      <div className="flex gap-2">
                        <input
                          className={inputCls(false)}
                          value={hl}
                          onChange={(e) => setHl(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addHighlight(hl); } }}
                          placeholder="Type a highlight and press Enter"
                          disabled={f.highlights.length >= MAX_HIGHLIGHTS}
                          aria-label="Add a highlight"
                        />
                        <button type="button" onClick={() => addHighlight(hl)} disabled={!hl.trim() || f.highlights.length >= MAX_HIGHLIGHTS}
                          className="rounded-xl bg-[#5b3df5] px-5 font-bold text-white transition hover:bg-[#4528d6] disabled:opacity-40">
                          Add
                        </button>
                      </div>
                      {f.highlights.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {f.highlights.map((h) => (
                            <li key={h} className="bk-pop flex items-center gap-2 rounded-full bg-[#ffc53d]/30 py-1.5 pl-3 pr-2 text-sm font-semibold">
                              ✦ {h}
                              <button type="button" aria-label={`Remove ${h}`} onClick={() => set("highlights", f.highlights.filter((x) => x !== h))}
                                className="grid h-5 w-5 place-items-center rounded-full text-xs transition hover:bg-black/10">✕</button>
                            </li>
                          ))}
                        </ul>
                      )}
                      {f.highlights.length < MAX_HIGHLIGHTS && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6b7094]">
                          Quick add:
                          {SUGGEST.filter((s) => !f.highlights.includes(s)).slice(0, 4).map((s) => (
                            <button key={s} type="button" onClick={() => addHighlight(s)} className="rounded-full border border-dashed border-[#c5cbe3] px-3 py-1 font-semibold transition hover:border-[#5b3df5] hover:text-[#5b3df5]">
                              + {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 4 */}
                {step === 3 && (
                  <div className="grid gap-6">
                    <div>
                      <GroupLabel error={errors.video}>Artist video <span className="font-normal text-[#6b7094]">(optional, 5–15 seconds)</span></GroupLabel>
                      <div
                        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                        onDragLeave={() => setDrag(false)}
                        onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
                        className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition duration-300 ${
                          drag ? "scale-[1.01] border-[#5b3df5] bg-[#5b3df5]/5" : "border-[#d9deef] bg-[#f6f7fc]"
                        }`}
                      >
                        {videoSrc ? (
                          <div className="relative h-44 bg-black">
                            <video key={videoSrc} src={videoSrc} autoPlay muted loop playsInline className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.opacity = 0.2)} />
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-3 text-sm font-semibold text-white">
                              <span className="truncate">{localName || "Video link"}</span>
                              <button type="button" onClick={clearVideo} className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-md transition hover:bg-white/40">Remove</button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#5b3df5]/10 text-[#5b3df5]">
                              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                              </svg>
                            </span>
                            <p className="font-bold">Drag a short clip here</p>
                            <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full bg-[#15183a] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-[#5b3df5]">
                              Choose file
                            </button>
                            <p className="text-xs text-[#6b7094]">MP4, under 15 MB. Uploads are saved once the backend is connected.</p>
                          </div>
                        )}
                        <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                      </div>
                      <div className="mt-3">
                        <Field label="Or paste a video link" hint="Saved right now">
                          <input className={inputCls(false)} value={f.video} onChange={(e) => set("video", e.target.value)} placeholder="https://… .mp4" />
                        </Field>
                      </div>
                    </div>

                    <div>
                      <GroupLabel>Card colour <span className="font-normal text-[#6b7094]">(shown when there's no video)</span></GroupLabel>
                      <div className="flex flex-wrap gap-3">
                        {GRADIENTS.map((g) => (
                          <button key={g.name} type="button" title={g.name} aria-label={g.name} aria-pressed={f.gradient === g.cls} onClick={() => set("gradient", g.cls)}
                            className={`h-10 w-10 rounded-full bg-gradient-to-br ${g.cls} transition duration-200 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5] ${
                              f.gradient === g.cls ? "scale-110 ring-2 ring-[#15183a] ring-offset-2" : ""
                            }`} />
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-sm font-semibold">Base ticket price</span>
                          <button type="button" role="switch" aria-checked={f.isFree} onClick={() => set("isFree", !f.isFree)} className="flex items-center gap-2 text-xs font-semibold text-[#4a4f73]">
                            Free event
                            <span className={`relative h-5 w-9 rounded-full transition-colors ${f.isFree ? "bg-[#5b3df5]" : "bg-[#d9deef]"}`}>
                              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${f.isFree ? "left-[18px]" : "left-0.5"}`} />
                            </span>
                          </button>
                        </div>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#6b7094]">₹</span>
                          <input type="number" min="0" disabled={f.isFree} className={`${inputCls(errors.price)} pl-9 disabled:bg-[#eef1f9]`} value={f.isFree ? "" : f.price} onChange={(e) => set("price", e.target.value)} placeholder={f.isFree ? "Free" : "e.g. 1499"} aria-label="Base ticket price" />
                        </div>
                        {errors.price && <span className="bk-fade mt-1 block text-xs font-medium text-rose-600">{errors.price}</span>}
                      </div>

                      <div>
                        <span className="mb-1.5 block text-sm font-semibold">Total seats</span>
                        <div className="flex items-stretch gap-2">
                          <button type="button" onClick={() => set("total", String(Math.max(1, totalSeats - 50)))} className="w-11 rounded-xl border border-[#d9deef] text-lg font-bold transition hover:border-[#5b3df5] active:scale-90" aria-label="Fewer seats">−</button>
                          <input type="number" min="1" className={`${inputCls(errors.total)} text-center`} value={f.total} onChange={(e) => set("total", e.target.value)} aria-label="Total seats" />
                          <button type="button" onClick={() => set("total", String(totalSeats + 50))} className="w-11 rounded-xl border border-[#d9deef] text-lg font-bold transition hover:border-[#5b3df5] active:scale-90" aria-label="More seats">+</button>
                        </div>
                        {errors.total && <span className="bk-fade mt-1 block text-xs font-medium text-rose-600">{errors.total}</span>}
                      </div>
                    </div>

                    {/* Tier preview */}
                    <div className="rounded-2xl bg-[#15183a] p-5 text-white">
                      <p className="text-sm font-semibold text-[#c9cdf3]">What attendees will pay per seat</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {TIERS.map((t) => (
                          <div key={t.name} className="rounded-xl bg-white/10 p-3 transition hover:bg-white/15">
                            <p className="text-xs text-[#c9cdf3]">{t.name} · rows {t.rows[0]}–{t.rows[t.rows.length - 1]}</p>
                            <p className="mt-1 text-xl font-extrabold text-[#ffc53d]">{basePrice === 0 ? "Free" : inr(tierPrice(basePrice, t.mult))}</p>
                          </div>
                        ))}
                      </div>
                      {basePrice > 0 && totalSeats > 0 && (
                        <p className="mt-4 text-sm text-[#c9cdf3]">
                          Potential ticket sales if sold out: <b className="text-white">{inr(potential)}</b>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Nav */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef1f9] pt-5">
                {step > 0 ? (
                  <button type="button" onClick={() => setStep(step - 1)} className="rounded-xl border border-[#d9deef] px-5 py-3 font-bold transition hover:border-[#5b3df5]">← Back</button>
                ) : <span />}

                <div className="flex flex-wrap items-center gap-3">
                  {canDraft && (
                    <button type="button" onClick={() => submit("draft")} disabled={saving} className="rounded-xl px-4 py-3 font-bold text-[#4a4f73] transition hover:text-[#5b3df5] disabled:opacity-50">
                      Save as draft
                    </button>
                  )}
                  {step < STEPS.length - 1 ? (
                    <button type="button" onClick={next} className="group rounded-xl bg-[#5b3df5] px-6 py-3 font-bold text-white transition hover:bg-[#4528d6] active:scale-95">
                      Next <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                    </button>
                  ) : (
                    <button type="button" onClick={() => submit(primaryMode)} disabled={saving} className="flex min-w-[10rem] items-center justify-center rounded-xl bg-[#ffc53d] px-6 py-3 font-bold text-[#15183a] transition hover:bg-[#ffb800] active:scale-95 disabled:opacity-70">
                      {saving ? (
                        <span className="flex items-center gap-2">
                          <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" /><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                          Saving…
                        </span>
                      ) : primaryLabel}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Live preview */}
          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <p className="flex items-center gap-2 text-sm font-bold text-[#4a4f73]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#16a34a]" /> Live preview
            </p>
            <PreviewCard f={f} videoSrc={videoSrc} />
            <div className="rounded-2xl border border-[#d9deef] bg-white p-4 text-sm">
              <p className="font-bold">On your event page</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                <div><dt className="text-xs text-[#6b7094]">Starts</dt><dd className="font-semibold">{f.time ? fmtTime(f.time) : "—"}</dd></div>
                <div><dt className="text-xs text-[#6b7094]">Doors</dt><dd className="font-semibold">{f.doors ? fmtTime(f.doors) : "—"}</dd></div>
                <div><dt className="text-xs text-[#6b7094]">Duration</dt><dd className="font-semibold">{f.duration}</dd></div>
                <div><dt className="text-xs text-[#6b7094]">Age</dt><dd className="font-semibold">{f.age}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-[#6b7094]">Language</dt><dd className="font-semibold">{f.languages.join(", ") || "—"}</dd></div>
              </dl>
            </div>
          </aside>
        </div>
      </div>

      {done && (
        <DoneOverlay
          title={done.mode === "draft" ? "Draft saved" : done.mode === "update" ? "Event updated!" : "Event published!"}
          subtitle={done.mode === "draft" ? "Finish it whenever you're ready." : done.mode === "update" ? "Your changes are live." : "Your event is now visible to attendees."}
          primary={{ to: "/organizer/events", label: "Go to my events" }}
          secondary={!editing ? { label: "Post another event", onClick: () => { setDone(null); setF(blankForm()); setStep(0); setMax(0); setLocalVideo(null); setLocalName(""); } } : null}
        />
      )}

      <style>{ANIM_CSS}</style>
    </div>
  );
}
