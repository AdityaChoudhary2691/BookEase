import { useState } from "react";

/*
  BookEase – Login / Register page (Tailwind CSS, frontend only)

  Demo login:  username "aa"  /  password "12"
  (Registering with the username "aa" fails on purpose, so you can see the error animation.)

  Spring Boot hookup later:
  1. Set USE_MOCK = false and API_BASE to your backend URL.
  2. POST /api/auth/login     body { username, password }
                              returns { token, username, role }   (role: "USER" | "ORGANIZER")
  3. POST /api/auth/register  body { fullName, email, username, password, role }
                              returns 201 (or 409 if the username is taken)
  4. Google login uses Spring Security OAuth2: /oauth2/authorization/google
  5. The JWT is kept in localStorage under "bookease_token". Send it as
     "Authorization: Bearer <token>" on later requests.

  Needs only Tailwind (v3 or v4). Animations are defined in the small <style> block at the bottom.
*/

const USE_MOCK = true;
const API_BASE = "http://localhost:8080";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const authApi = {
  async login({ username, password, role }) {
    if (USE_MOCK) {
      await sleep(900);
      if (username === "aa" && password === "12") {
        return { token: "mock-jwt-token", username, role };
      }
      throw new Error("Invalid username or password");
    }
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      throw new Error(res.status === 401 ? "Invalid username or password" : "Something went wrong. Please try again.");
    }
    return res.json(); // { token, username, role }
  },

  async register(data) {
    if (USE_MOCK) {
      await sleep(1000);
      if (data.username === "aa") throw new Error("That username is already taken");
      return { ok: true };
    }
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.status === 409) throw new Error("That username is already taken");
    if (!res.ok) throw new Error("Could not create your account. Please try again.");
    return { ok: true };
  },

  googleLogin() {
    if (USE_MOCK) return false;
    window.location.href = `${API_BASE}/oauth2/authorization/google`;
    return true;
  },
};

const ROLES = [
  { value: "USER", title: "Attendee", sub: "Book tickets" },
  { value: "ORGANIZER", title: "Organizer", sub: "List your events" },
];

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* ---------- small pieces ---------- */

function Field({ id, label, type = "text", value, onChange, error, placeholder, autoComplete, right }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#15183a]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          className={`w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-[#15183a] outline-none transition placeholder:text-[#9a9fbf] focus:ring-4 ${
            right ? "pr-16" : ""
          } ${
            error
              ? "border-rose-500 focus:ring-rose-500/20"
              : "border-[#d9deef] focus:border-[#5b3df5] focus:ring-[#5b3df5]/20"
          }`}
        />
        {right && <div className="absolute inset-y-0 right-3 flex items-center">{right}</div>}
      </div>
      {error?.trim() && <p className="bk-fadeup mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function RoleToggle({ role, setRole, label }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-[#15183a]">{label}</legend>
      <div className="relative grid grid-cols-2 rounded-xl bg-[#eef1f9] p-1">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow transition-transform duration-300 ease-out ${
            role === "ORGANIZER" ? "translate-x-full" : "translate-x-0"
          }`}
        />
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            aria-pressed={role === r.value}
            onClick={() => setRole(r.value)}
            className="relative z-10 rounded-lg px-3 py-2 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5]"
          >
            <span className={`block text-sm font-bold ${role === r.value ? "text-[#5b3df5]" : "text-[#4a4f73]"}`}>
              {r.title}
            </span>
            <span className="block text-xs text-[#6b7094]">{r.sub}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function GoogleButton({ onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#d9deef] bg-white px-4 py-3 text-[15px] font-semibold text-[#15183a] transition hover:-translate-y-0.5 hover:border-[#5b3df5] hover:shadow-md disabled:opacity-60"
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      Continue with Google
    </button>
  );
}

function SuccessOverlay({ title, subtitle }) {
  return (
    <div className="bk-fadeup absolute inset-0 z-20 flex flex-col items-center justify-center rounded-3xl bg-white px-6 text-center">
      <div className="relative grid h-28 w-28 place-items-center">
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="bk-burst absolute h-2 w-2 rounded-full"
            style={{
              "--a": `${i * 30}deg`,
              background: i % 2 ? "#ffc53d" : "#5b3df5",
              animationDelay: "0.35s",
            }}
          />
        ))}
        <svg viewBox="0 0 88 88" className="bk-pop h-24 w-24">
          <circle cx="44" cy="44" r="36" fill="#ecfdf3" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" className="bk-draw" style={{ strokeDasharray: 227, strokeDashoffset: 227 }} />
          <path d="M26 45 l12 12 l24 -26" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="bk-draw" style={{ strokeDasharray: 60, strokeDashoffset: 60, animationDelay: "0.45s" }} />
        </svg>
      </div>
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#15183a]">{title}</h2>
      <p className="mt-1 text-[#4a4f73]">{subtitle}</p>
    </div>
  );
}

function BrandPanel() {
  const tickets = [
    { t: "Arijit Singh Live", d: "20 Dec · Delhi", r: "-6deg", pos: "left-4 top-0", delay: "0s" },
    { t: "DevSummit India", d: "16 Jan · Bengaluru", r: "4deg", pos: "right-0 top-28", delay: "1.2s" },
    { t: "Jazz Under the Stars", d: "27 Dec · Mumbai", r: "-2deg", pos: "left-12 top-56", delay: "2.4s" },
  ];
  return (
    <aside className="relative hidden overflow-hidden bg-[#15183a] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="bk-blob absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#5b3df5]/50 blur-3xl" />
      <div className="bk-blob absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#ffc53d]/25 blur-3xl" style={{ animationDelay: "-6s" }} />

      <a href="/" className="relative text-2xl font-extrabold tracking-tight">BookEase</a>

      <div className="relative mx-auto h-[22rem] w-full max-w-sm">
        {tickets.map((k) => (
          <div
            key={k.t}
            className={`bk-float absolute ${k.pos} flex w-64 overflow-hidden rounded-2xl bg-white text-[#15183a] shadow-2xl`}
            style={{ "--r": k.r, animationDelay: k.delay }}
          >
            <div className="grid w-14 place-items-center bg-[#5b3df5] text-xs font-bold text-white [writing-mode:vertical-rl] rotate-180">
              ADMIT ONE
            </div>
            <div className="border-l-2 border-dashed border-[#d9deef] p-4">
              <p className="font-extrabold leading-tight">{k.t}</p>
              <p className="mt-1 text-sm text-[#4a4f73]">{k.d}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="relative">
        <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
          Your next night out<br />starts here.
        </h2>
        <p className="mt-3 max-w-sm text-[#c9cdf3]">
          Discover events, pick your seats and book in seconds, or list your own show and fill the room.
        </p>
      </div>
    </aside>
  );
}

/* ---------- main page ---------- */

export default function Login({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [role, setRole] = useState("USER");
  const [status, setStatus] = useState("idle"); // idle | loading | success
  const [successMsg, setSuccessMsg] = useState({ title: "", subtitle: "" });
  const [notice, setNotice] = useState(null); // { kind: "error" | "info", text }
  const [shake, setShake] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    username: "",
    password: "",
    confirm: "",
  });
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const busy = status !== "idle";

  const fail = (text) => {
    setNotice({ kind: "error", text });
    setShake(true);
    setTimeout(() => setShake(false), 600);
    setStatus("idle");
  };

  const switchMode = (m) => {
    setMode(m);
    setNotice(null);
    setErrors({});
    setShowPw(false);
  };

  const finishLogin = (user) => {
    localStorage.setItem("bookease_token", user.token);
    localStorage.setItem("bookease_user", JSON.stringify({ username: user.username, role: user.role }));
    if (onAuthSuccess) onAuthSuccess(user);
    else window.location.href = user.role === "ORGANIZER" ? "/organizer/dashboard" : "/";
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = "Enter your username";
    if (!form.password) errs.password = "Enter your password";
    setErrors(errs);
    if (Object.keys(errs).length) return fail("Please fill in both fields.");

    setNotice(null);
    setStatus("loading");
    try {
      const user = await authApi.login({ username: form.username.trim(), password: form.password, role });
      setSuccessMsg({
        title: `Welcome back, ${user.username}!`,
        subtitle: user.role === "ORGANIZER" ? "Opening your organizer dashboard…" : "Finding events for you…",
      });
      setStatus("success");
      setTimeout(() => finishLogin(user), 2000);
    } catch (err) {
      setErrors({ username: " ", password: " " });
      fail(err.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = "Enter your full name";
    if (!emailOk(form.email)) errs.email = "Enter a valid email address";
    if (form.username.trim().length < 2) errs.username = "At least 2 characters";
    if (form.password.length < 6) errs.password = "At least 6 characters";
    if (form.confirm !== form.password) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return fail("Please fix the highlighted fields.");

    setNotice(null);
    setStatus("loading");
    try {
      await authApi.register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        username: form.username.trim(),
        password: form.password,
        role,
      });
      setSuccessMsg({ title: "Account created!", subtitle: "Taking you to log in…" });
      setStatus("success");
      setTimeout(() => {
        setStatus("idle");
        switchMode("login");
        setForm((f) => ({ ...f, password: "", confirm: "" }));
        setNotice({ kind: "info", text: "Your account is ready. Log in to continue." });
      }, 2000);
    } catch (err) {
      setErrors({ username: err.message.includes("username") ? err.message : undefined });
      fail(err.message);
    }
  };

  const handleGoogle = () => {
    if (!authApi.googleLogin()) {
      setNotice({ kind: "info", text: "Google sign-in will work once the backend is connected." });
    }
  };

  const pwToggle = (
    <button
      type="button"
      onClick={() => setShowPw((s) => !s)}
      className="rounded px-1 text-xs font-bold text-[#5b3df5] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5b3df5]"
    >
      {showPw ? "Hide" : "Show"}
    </button>
  );

  const isLogin = mode === "login";

  return (
    <div className="grid min-h-screen bg-[#eef1f9] text-[#15183a] lg:grid-cols-2">
      <BrandPanel />

      <main className="flex items-center justify-center px-5 py-10">
        <div className={`relative w-full max-w-md overflow-hidden rounded-3xl border border-[#d9deef] bg-white p-7 shadow-xl sm:p-9 ${shake ? "bk-shake" : ""}`}>
          {status === "success" && <SuccessOverlay {...successMsg} />}

          <a href="/" className="mb-6 block text-xl font-extrabold tracking-tight lg:hidden">BookEase</a>

          {/* Mode tabs */}
          <div className="mb-6 flex gap-6 border-b border-[#d9deef]" role="tablist">
            {[["login", "Log in"], ["register", "Create account"]].map(([m, label]) => (
              <button
                key={m}
                role="tab"
                type="button"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                disabled={busy}
                className={`-mb-px border-b-2 pb-3 text-[15px] font-bold transition-colors ${
                  mode === m ? "border-[#5b3df5] text-[#5b3df5]" : "border-transparent text-[#6b7094] hover:text-[#15183a]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div key={mode} className="bk-fadeup">
            <h1 className="text-2xl font-extrabold tracking-tight">
              {isLogin ? "Welcome back" : "Join BookEase"}
            </h1>
            <p className="mb-5 mt-1 text-[#4a4f73]">
              {isLogin ? "Log in to book seats or manage your events." : "Choose how you'll use BookEase."}
            </p>

            {/* Notice banner */}
            {notice && (
              <div
                role="alert"
                className={`bk-fadeup mb-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${
                  notice.kind === "error"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-violet-200 bg-violet-50 text-[#4528d6]"
                }`}
              >
                <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  {notice.kind === "error" ? (
                    <>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M9 9l6 6M15 9l-6 6" className="bk-cross" />
                    </>
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 11v5M12 8h.01" />
                    </>
                  )}
                </svg>
                {notice.text}
              </div>
            )}

            <form onSubmit={isLogin ? handleLogin : handleRegister} noValidate className="space-y-4">
              <RoleToggle role={role} setRole={setRole} label={isLogin ? "I'm logging in as" : "I want to"} />

              {!isLogin && (
                <>
                  <Field id="fullName" label="Full name" value={form.fullName} onChange={set("fullName")} error={errors.fullName} autoComplete="name" placeholder="Aditya Sharma" />
                  <Field id="email" label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" placeholder="you@example.com" />
                </>
              )}

              <Field id="username" label="Username" value={form.username} onChange={set("username")} error={errors.username} autoComplete="username" placeholder="Your username" />
              <Field
                id="password"
                label="Password"
                type={showPw ? "text" : "password"}
                value={form.password}
                onChange={set("password")}
                error={errors.password}
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder={isLogin ? "Your password" : "At least 6 characters"}
                right={pwToggle}
              />
              {!isLogin && (
                <Field id="confirm" label="Confirm password" type={showPw ? "text" : "password"} value={form.confirm} onChange={set("confirm")} error={errors.confirm} autoComplete="new-password" placeholder="Repeat your password" />
              )}

              <button
                type="submit"
                disabled={busy}
                className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-[#5b3df5] px-5 py-3.5 font-bold text-white transition hover:bg-[#4528d6] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                {status === "loading" ? (
                  <span className="relative flex items-center gap-2">
                    <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" />
                      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                    {isLogin ? "Logging in…" : "Creating account…"}
                  </span>
                ) : (
                  <span className="relative">{isLogin ? "Log in" : "Create account"}</span>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#9a9fbf]">
              <span className="h-px flex-1 bg-[#d9deef]" /> or <span className="h-px flex-1 bg-[#d9deef]" />
            </div>

            <GoogleButton onClick={handleGoogle} disabled={busy} />

            <p className="mt-6 text-center text-sm text-[#4a4f73]">
              {isLogin ? "New to BookEase?" : "Already have an account?"}{" "}
              <button type="button" onClick={() => switchMode(isLogin ? "register" : "login")} disabled={busy} className="font-bold text-[#5b3df5] hover:underline">
                {isLogin ? "Create an account" : "Log in"}
              </button>
            </p>

            {isLogin && (
              <p className="mt-4 rounded-lg bg-[#eef1f9] px-3 py-2 text-center text-xs text-[#6b7094]">
                Demo login: <b>aa</b> / <b>12</b>
              </p>
            )}
          </div>
        </div>
      </main>

      <style>{`
        @keyframes bk-float { 0%,100% { transform: translateY(0) rotate(var(--r,0deg)); } 50% { transform: translateY(-14px) rotate(var(--r,0deg)); } }
        @keyframes bk-shake { 0%,100% { transform: translateX(0); } 15% { transform: translateX(-10px); } 30% { transform: translateX(9px); } 45% { transform: translateX(-7px); } 60% { transform: translateX(5px); } 75% { transform: translateX(-3px); } }
        @keyframes bk-pop { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes bk-draw { to { stroke-dashoffset: 0; } }
        @keyframes bk-fadeup { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bk-burst { 0% { transform: rotate(var(--a)) translateY(0); opacity: 1; } 100% { transform: rotate(var(--a)) translateY(-70px); opacity: 0; } }
        @keyframes bk-blob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(40px,30px) scale(1.15); } }
        @keyframes bk-cross { from { stroke-dasharray: 20; stroke-dashoffset: 20; } to { stroke-dasharray: 20; stroke-dashoffset: 0; } }
        .bk-float { animation: bk-float 6s ease-in-out infinite; }
        .bk-shake { animation: bk-shake 0.55s cubic-bezier(.36,.07,.19,.97); }
        .bk-pop { animation: bk-pop 0.5s ease-out both; }
        .bk-draw { animation: bk-draw 0.6s ease-out forwards; }
        .bk-fadeup { animation: bk-fadeup 0.35s ease-out both; }
        .bk-burst { animation: bk-burst 0.9s ease-out both; }
        .bk-blob { animation: bk-blob 14s ease-in-out infinite; }
        .bk-cross { animation: bk-cross 0.4s ease-out 0.1s both; }
        @media (prefers-reduced-motion: reduce) {
          .bk-float, .bk-blob, .bk-burst { animation: none; }
          .bk-shake, .bk-pop, .bk-fadeup { animation-duration: 0.01s; }
        }
      `}</style>
    </div>
  );
}