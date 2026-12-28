import React, { useId, useState } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { ICGCLogo } from "./ICGCLogo";
import { StaffRole, StaffUser } from "../types";

export const MIN_STAFF_PASSWORD_LENGTH = 10;

type SignedInUser = Omit<StaffUser, "passcode" | "dateAdded"> & { createdAt?: string };

/** The areas a new staff member can ask to work in. Head administrator is
 *  never self-service: an existing head administrator has to grant it. */
export const REQUESTABLE_ROLES: { value: Exclude<StaffRole, "super-admin">; label: string; hint: string }[] = [
  { value: "secretariat", label: "Secretariat & correspondence", hint: "Messages, event sign-ups, photo albums" },
  { value: "protocol", label: "Protocol & guest reception", hint: "Visit plans and event sign-ups" },
  { value: "pastoral", label: "Pastoral care & prayer", hint: "Prayer requests" },
  { value: "finance", label: "Treasury & accounts", hint: "Giving records" },
];

/** Mirrors the server's rules so people see problems before they submit. */
export function passwordHint(password: string): string | null {
  if (password.length < MIN_STAFF_PASSWORD_LENGTH)
    return `At least ${MIN_STAFF_PASSWORD_LENGTH} characters.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    return "Use a mix of letters and numbers.";
  return null;
}

const inputClass =
  "w-full px-4 py-3 bg-white border border-mist-300 rounded-xl text-forest-950 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 focus:border-gold-500 placeholder-slate-400";
const labelClass = "block text-sm font-semibold text-forest-900 mb-1.5";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className={`${inputClass} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-500 hover:text-forest-900 cursor-pointer"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function Message({ tone, children }: { tone: "error" | "info" | "success"; children: React.ReactNode }) {
  const styles = {
    error: "bg-red-50 border-red-200 text-red-800",
    info: "bg-gold-50 border-gold-300 text-forest-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`p-3.5 rounded-xl border text-sm leading-relaxed ${styles}`}>
      {children}
    </div>
  );
}

const primaryButton =
  "w-full py-3.5 rounded-xl bg-forest-950 hover:bg-forest-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer";

/** The frame shared by every signed-out staff screen. */
function StaffFrame({ onHome, children }: { onHome: () => void; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-forest-950 flex flex-col">
      <header className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between border-b border-forest-800">
        <ICGCLogo size="sm" variant="horizontal" theme="dark" forceWhite={true} />
        <button
          type="button"
          onClick={onHome}
          className="text-sm text-emerald-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-gold-400" />
          <span>Church website</span>
        </button>
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md bg-mist-50 rounded-3xl shadow-2xl p-6 sm:p-9">{children}</div>
      </main>
      <p className="pb-6 text-center text-xs text-emerald-200/60 flex items-center justify-center gap-1.5">
        <Lock className="w-3.5 h-3.5" /> Signed-in sessions end after 8 hours, or 30 minutes without activity.
      </p>
    </div>
  );
}

function Heading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <div className="mb-7">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl text-forest-950 leading-tight">{title}</h1>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{intro}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function StaffSignIn({
  notice,
  onSignedIn,
  onHome,
}: {
  /** Why the person is back here, e.g. their session ended. */
  notice?: string;
  onSignedIn: (user: SignedInUser) => void;
  onHome: () => void;
}) {
  const [mode, setMode] = useState<"sign-in" | "request" | "requested">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  // Request-access fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState<Exclude<StaffRole, "super-admin">>("secretariat");
  const [confirm, setConfirm] = useState("");
  const [website, setWebsite] = useState("");

  const switchMode = (next: typeof mode) => {
    setMode(next);
    setError("");
    setPassword("");
    setConfirm("");
  };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error || "Sign-in didn't work. Please try again.");
        return;
      }
      setPassword("");
      onSignedIn(payload.user);
    } catch {
      setError("The staff service can't be reached right now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const requestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const hint = passwordHint(password);
    if (hint) return setError(`Password: ${hint}`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, department, role, password, website }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error || "Your request couldn't be sent. Please try again.");
        return;
      }
      setPassword("");
      setConfirm("");
      setMode("requested");
    } catch {
      setError("The staff service can't be reached right now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (mode === "requested") {
    return (
      <StaffFrame onHome={onHome}>
        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-5">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <Heading
          eyebrow="Request sent"
          title="Thank you. We'll take it from here."
          intro="The head administrator reviews every request before an account opens. Let them know you've asked. Once they approve it, sign in with the email and password you just chose."
        />
        <button type="button" onClick={() => switchMode("sign-in")} className={primaryButton}>
          Back to sign in
        </button>
      </StaffFrame>
    );
  }

  if (mode === "request") {
    return (
      <StaffFrame onHome={onHome}>
        <Heading
          eyebrow="New staff member"
          title="Request staff access"
          intro="Tell us who you are and where you serve. The head administrator approves every account, so only appointed staff get in."
        />
        <form onSubmit={requestAccess} className="space-y-4">
          {error && <Message tone="error">{error}</Message>}
          <Field label="Full name">
            {(id) => <input id={id} required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={inputClass} />}
          </Field>
          <Field label="Email">
            {(id) => <input id={id} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputClass} />}
          </Field>
          <Field label="Phone (optional)">
            {(id) => <input id={id} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" className={inputClass} />}
          </Field>
          <Field label="Department or ministry" hint="For example: Media team, Ushering, Church office">
            {(id) => <input id={id} required value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass} />}
          </Field>
          <Field label="What will you work on?" hint={REQUESTABLE_ROLES.find((r) => r.value === role)?.hint}>
            {(id) => (
              <select id={id} value={role} onChange={(e) => setRole(e.target.value as typeof role)} className={inputClass}>
                {REQUESTABLE_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Choose a password" hint={`At least ${MIN_STAFF_PASSWORD_LENGTH} characters, with letters and numbers.`}>
            {(id) => <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="new-password" />}
          </Field>
          <Field label="Type the password again">
            {(id) => <PasswordInput id={id} value={confirm} onChange={setConfirm} autoComplete="new-password" />}
          </Field>
          {/* Hidden from people; bots that fill every field give themselves away. */}
          <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
          <button type="submit" disabled={busy} className={primaryButton}>
            <UserPlus className="w-4 h-4" />
            {busy ? "Sending…" : "Send request"}
          </button>
        </form>
        <p className="mt-6 text-sm text-slate-600 text-center">
          Already have an account?{" "}
          <button type="button" onClick={() => switchMode("sign-in")} className="font-semibold text-forest-900 underline underline-offset-2 cursor-pointer">
            Sign in
          </button>
        </p>
      </StaffFrame>
    );
  }

  return (
    <StaffFrame onHome={onHome}>
      <Heading
        eyebrow="Wisdom Temple staff"
        title="Sign in to the staff portal"
        intro="For church staff and department leads. Members and visitors don't need an account."
      />
      <form onSubmit={signIn} className="space-y-4">
        {(error || notice) && <Message tone={error ? "error" : "info"}>{error || notice}</Message>}
        <Field label="Email">
          {(id) => (
            <input
              id={id}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Password">
          {(id) => <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="current-password" />}
        </Field>
        <button type="submit" disabled={busy} className={primaryButton}>
          <KeyRound className="w-4 h-4" />
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => setShowForgot((v) => !v)}
          aria-expanded={showForgot}
          className="text-sm font-semibold text-forest-800 underline underline-offset-2 cursor-pointer"
        >
          Forgot your password?
        </button>
        {showForgot && (
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            To keep church records safe, only the head administrator can reset passwords. Ask them to set a temporary
            one for you. You'll choose your own as soon as you sign in.
          </p>
        )}
      </div>

      <div className="mt-7 pt-6 border-t border-mist-300 text-center">
        <p className="text-sm text-slate-600">New to the staff team?</p>
        <button
          type="button"
          onClick={() => switchMode("request")}
          className="mt-2 w-full py-3 rounded-xl border border-forest-900/20 hover:border-forest-900 text-forest-950 font-semibold text-sm transition-colors cursor-pointer"
        >
          Request access
        </button>
      </div>
    </StaffFrame>
  );
}

/* ------------------------------------------------------------------ */

/** Lets a signed-in staff member replace their password. With `required`
 *  it is the whole screen, shown after signing in with a temporary one. */
export function ChangePasswordForm({
  required = false,
  onChanged,
  onCancel,
  onHome,
}: {
  required?: boolean;
  onChanged: (user: SignedInUser) => void;
  onCancel: () => void;
  onHome: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const hint = passwordHint(next);
    if (hint) return setError(`New password: ${hint}`);
    if (next !== confirm) return setError("The two new passwords don't match.");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error || "Your password couldn't be changed. Please try again.");
        return;
      }
      onChanged(payload.user);
    } catch {
      setError("The staff service can't be reached right now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const form = (
    <form onSubmit={submit} className="space-y-4">
      {error && <Message tone="error">{error}</Message>}
      <Field label={required ? "Temporary password" : "Current password"}>
        {(id) => <PasswordInput id={id} value={current} onChange={setCurrent} autoComplete="current-password" />}
      </Field>
      <Field label="New password" hint={`At least ${MIN_STAFF_PASSWORD_LENGTH} characters, with letters and numbers. Signs you out on other devices.`}>
        {(id) => <PasswordInput id={id} value={next} onChange={setNext} autoComplete="new-password" />}
      </Field>
      <Field label="Type the new password again">
        {(id) => <PasswordInput id={id} value={confirm} onChange={setConfirm} autoComplete="new-password" />}
      </Field>
      <button type="submit" disabled={busy} className={primaryButton}>
        <KeyRound className="w-4 h-4" />
        {busy ? "Saving…" : "Save new password"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="w-full py-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-forest-950 cursor-pointer"
      >
        {required ? "Sign out" : "Cancel"}
      </button>
    </form>
  );

  if (required) {
    return (
      <StaffFrame onHome={onHome}>
        <Heading
          eyebrow="One more step"
          title="Choose your own password"
          intro="You signed in with a temporary password from the head administrator. Replace it with one only you know."
        />
        {form}
      </StaffFrame>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-forest-950/70 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="change-password-title">
      <div className="w-full max-w-md bg-mist-50 rounded-3xl shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <h2 id="change-password-title" className="font-display text-2xl text-forest-950">
          Change your password
        </h2>
        <p className="mt-1.5 mb-6 text-sm text-slate-600">Use one you don't use anywhere else.</p>
        {form}
      </div>
    </div>
  );
}
