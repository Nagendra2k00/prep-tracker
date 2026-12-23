"use client";
import { useState } from "react";

export default function LoginForm() {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "signup";

  async function send(action, data) {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/auth/" + action, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data || {}),
      });
      if (r.ok) { location.href = "/"; return; }
      setError((await r.json().catch(() => ({}))).error || "That didn't work. Try again.");
    } catch { setError("Can't reach the server. Check your connection."); }
    setBusy(false);
  }
  return (
    <main className="login">
      <section>
        <h1>Prep Tracker</h1>
        <p>A 29-day plan for full-stack interviews. Short lessons, 42 LeetCode problems, and one place to track it all.</p>
        <div className="days" aria-hidden="true">{Array.from({ length: 29 }, (_, i) => <i key={i} />)}</div>
      </section>
      <form onSubmit={e => { e.preventDefault(); send(mode, Object.fromEntries(new FormData(e.currentTarget))); }}>
        <h2>{isNew ? "Create account" : "Log in"}</h2>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} required />
        {isNew && <p className="sub">At least 8 characters. There is no password reset, so save it somewhere safe.</p>}
        <p className="error" role="alert">{error}</p>
        <button className="btn main" disabled={busy}>{isNew ? "Create account" : "Log in"}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => send("guest")}>Try as guest</button>
        <button type="button" className="link" onClick={() => { setMode(isNew ? "login" : "signup"); setError(""); }}>
          {isNew ? "I already have an account" : "New here? Create an account"}</button>
      </form>
    </main>
  );
}
