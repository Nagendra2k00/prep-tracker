"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { allIds, plan, addDays } from "@/lib/items";
import { useNotes } from "./useNotes";

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
const MENU = [
  { href: "/", label: "Home", also: ["/plan"], icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/learn", label: "Learn", also: ["/topics"], icon: "M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v14" },
  { href: "/dsa", label: "DSA", also: [], icon: "M8 7l-5 5 5 5M16 7l5 5-5 5" },
  { href: "/notes", label: "Notes", also: [], icon: "M5 4h14v10l-6 6H5zM19 14h-6v6M9 9h6" },
  { href: "/review", label: "Review", also: [], icon: "M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5" },
];
const EMPTY = { done: false, doneOn: null, redoOn: null };

export default function Shell({ name, guest, start, serverToday, saved, savedNotes, children }) {
  const [progress, setProgress] = useState(saved);
  const [today, setToday] = useState(serverToday);
  const [error, setError] = useState("");
  const { notes, saveNote, deleteNote, deleted, undoDelete } = useNotes(savedNotes, setError);
  const latest = useRef(saved), stored = useRef({ ...saved }), queue = useRef({}), busy = useRef({});
  const path = usePathname();

  useEffect(() => {
    const tick = () => setToday(new Intl.DateTimeFormat("en-CA").format(new Date()));
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => document.removeEventListener("visibilitychange", tick);
  }, []);
  const put = (id, v) => { latest.current = { ...latest.current, [id]: v }; setProgress(latest.current); };
  const get = id => progress[id] || EMPTY;

  // Show the change at once, then save. One request at a time per item, newest value wins.
  async function save(id, patch) {
    const value = { ...EMPTY, ...latest.current[id], ...patch, id };
    put(id, value);
    queue.current[id] = value;
    if (busy.current[id]) return;
    busy.current[id] = true;
    while (queue.current[id]) {
      const v = queue.current[id];
      delete queue.current[id];
      try {
        const r = await fetch("/api/progress", {
          method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(v),
        });
        if (r.status === 401) { location.href = "/login"; return; }
        if (!r.ok) throw new Error();
        stored.current[id] = v;
        setError("");
      } catch {
        if (!queue.current[id]) put(id, { ...EMPTY, ...stored.current[id] });
        setError("Your last change didn't save. Check your connection and try again.");
      }
    }
    busy.current[id] = false;
  }
  const isDone = id => get(id).done;
  const days = plan.map((ids, i) => ({ date: addDays(start, i), ids }));
  const due = allIds.filter(id => get(id).redoOn && get(id).redoOn <= today);
  const toggle = id => {
    const on = !isDone(id) || due.includes(id);
    save(id, { done: on, doneOn: on ? today : null, redoOn: on && !due.includes(id) ? get(id).redoOn : null });
  };
  const redo = id => save(id, { redoOn: get(id).redoOn ? null : addDays(today, 2) });
  const count = ids => `${ids.filter(isDone).length}/${ids.length}`;

  async function logout() {
    try { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; }
    catch { setError("Couldn't log out. Check your connection."); }
  }
  return (
    <Ctx.Provider value={{ get, isDone, save, toggle, redo, count, today, days, due, notes, saveNote, deleteNote }}>
      <div className="shell">
        <header>
          <Link href="/" className="brand">Prep Tracker</Link>
          <nav aria-label="Main">
            {MENU.map(m => {
              const on = path === m.href || m.also.some(p => path.startsWith(p));
              return <Link key={m.href} href={m.href} aria-current={on ? "page" : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.icon} /></svg>{m.label}</Link>;
            })}
          </nav>
          <button className="link" onClick={logout} title={"Signed in as " + name}>Log out</button>
        </header>
        <main>
          {guest && <p className="sub">Guest mode. Your progress is deleted after a day.</p>}
          <p className="error" role="alert">{error}</p>
          {children}
        </main>
        <div role="status">{deleted && <p className="toast">Note deleted<button onClick={undoDelete}>Undo</button></p>}</div>
      </div>
    </Ctx.Provider>
  );
}
