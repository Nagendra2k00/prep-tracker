"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TRACKS, items, nice, todayIn } from "@/lib/items";
import { useStore } from "./Shell";

const COLORS = ["Neon", "Light sage", "White", "Sage"];
const ICONS = {
  color: "M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11v.01M10 7.5v.01M14.5 7.5v.01",
  pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7",
  trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
  redo: "M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3",
};
const Tool = ({ icon, label, ...rest }) => (
  <button type="button" aria-label={label} title={label} {...rest}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[icon]} /></svg>
  </button>
);
const blank = n => !(n.title + n.body).trim();
const same = (a, b) => ["title", "body", "color", "pinned"].every(k => a[k] === b[k]);

// Saves while you type, and when it closes. `fresh` means the note doesn't exist yet.
function Editor({ note, fresh, paper, onClose }) {
  const { saveNote, deleteNote } = useStore();
  const [draft, setDraft] = useState(note), [colors, setColors] = useState(false);
  const [history, setHistory] = useState([note]), [at, setAt] = useState(0);
  const box = useRef(null), text = useRef(null), now = useRef(note), last = useRef(fresh ? null : note), gone = useRef(false);
  now.current = draft;

  const save = () => {
    const d = now.current;
    if (gone.current || blank(d) || (last.current && same(last.current, d) && !last.current.unsaved)) return;
    last.current = d;
    saveNote(d);
  };
  const finish = () => {
    if (!gone.current && blank(now.current) && last.current) { gone.current = true; deleteNote(last.current); }
    else save();
  };
  const latest = useRef({});
  useEffect(() => { latest.current = { save, finish, onClose }; });

  // One undo step, and one save, for each pause in typing.
  useEffect(() => {
    const t = setTimeout(() => {
      const h = history[at];
      if (h.title !== draft.title || h.body !== draft.body) { setHistory([...history.slice(0, at + 1), draft]); setAt(at + 1); }
      latest.current.save();
    }, 600);
    return () => clearTimeout(t);
  }, [draft]);

  useEffect(() => {
    const t = text.current;
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
    let outside = false;
    const down = e => { outside = !box.current?.contains(e.target); };
    const click = () => { if (outside) { outside = false; latest.current.finish(); latest.current.onClose(); } };
    const hide = () => document.hidden && latest.current.save();
    document.addEventListener("pointerdown", down);
    document.addEventListener("click", click);
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", hide);
      latest.current.finish();
    };
  }, []);

  const step = by => {
    const typed = history[at].title !== draft.title || history[at].body !== draft.body;
    const list = typed ? [...history.slice(0, at + 1), draft] : history;
    const to = (typed ? at + 1 : at) + by;
    setHistory(list); setAt(to);
    setDraft({ ...draft, title: list[to].title, body: list[to].body });
  };
  const change = e => setDraft({ ...draft, [e.target.name]: e.target.value });
  const canUndo = at > 0 || history[at].title !== draft.title || history[at].body !== draft.body;
  return (
    <div ref={box} className={"editor" + (paper ? " paper c" + draft.color : "")}
      onKeyDown={e => { if (e.key === "Escape") { finish(); onClose(); } }}>
      <input name="title" aria-label="Title" placeholder="Title" maxLength={120} value={draft.title} onChange={change} />
      <textarea ref={text} name="body" aria-label="Note" placeholder="Take a note..." maxLength={5000} value={draft.body} onChange={change} />
      {colors && <div className="colors">{COLORS.map((c, i) => (
        <button key={c} type="button" className={"c" + i} aria-label={c} title={c} aria-pressed={draft.color === i}
          onClick={() => setDraft({ ...draft, color: i })}><i /></button>))}</div>}
      <div className="tools">
        <Tool icon="color" label="Colour" aria-expanded={colors} onClick={() => setColors(!colors)} />
        <Tool icon="pin" label="Pin to top" aria-pressed={draft.pinned} onClick={() => setDraft({ ...draft, pinned: !draft.pinned })} />
        {!fresh && <Tool icon="trash" label="Delete" onClick={() => { gone.current = true; deleteNote(last.current); onClose(); }} />}
        <Tool icon="undo" label="Undo" disabled={!canUndo} onClick={() => step(-1)} />
        <Tool icon="redo" label="Redo" disabled={at >= history.length - 1} onClick={() => step(1)} />
        <button type="button" className="close" onClick={() => { finish(); onClose(); }}>Close</button>
      </div>
    </div>
  );
}

// Sticky notes beside one lesson.
export function LessonNotes({ lesson }) {
  const { notes } = useStore(), [fresh, setFresh] = useState(null), [open, setOpen] = useState(null);
  const mine = notes.filter(n => n.lesson === lesson && n.id !== fresh?.id);
  const start = () => setFresh({ id: crypto.randomUUID(), lesson, title: "", body: "", color: 0, pinned: false, created: new Date().toISOString() });
  return (
    <aside className="rail" aria-label="Notes on this lesson">
      {fresh ? <Editor key={fresh.id} note={fresh} fresh paper onClose={() => setFresh(null)} />
        : <button type="button" className="take" onClick={start}>Take a note...</button>}
      {mine.length > 0 && <div className="stickies">{mine.map(n => n.id === open
        ? <div key={n.id}><Editor note={n} paper onClose={() => setOpen(o => (o === n.id ? null : o))} /></div>
        : <button key={n.id} type="button" className={"sticky c" + n.color} onClick={() => setOpen(n.id)}>
          {n.title && <b>{n.title}</b>}<span>{n.body}</span>
          {(n.unsaved || n.pinned) && <em>{n.unsaved ? "Not saved" : "Pinned"}</em>}
        </button>)}</div>}
    </aside>
  );
}

// Every note as a plain list.
export function NotesPage() {
  const { notes, deleteNote } = useStore();
  const [find, setFind] = useState(""), [track, setTrack] = useState("all"), [open, setOpen] = useState(null);
  const word = find.trim().toLowerCase();
  const used = Object.keys(TRACKS).filter(t => notes.some(n => items[n.lesson].track === t));
  const on = used.includes(track) ? track : "all";
  const shown = notes.filter(n => n.id === open || ((on === "all" || items[n.lesson].track === on) &&
    `${n.title} ${n.body} ${items[n.lesson].title}`.toLowerCase().includes(word)));
  if (!notes.length) return <><h1>Notes</h1><p>No notes yet. Open a lesson and add one there.</p><Link className="btn" href="/learn">Go to Learn</Link></>;
  return <>
    <h1>Notes</h1>
    <input type="search" className="search" aria-label="Search notes" placeholder="Search notes" value={find} onChange={e => setFind(e.target.value)} />
    {used.length > 1 && <div className="chips">{["all", ...used].map(t => (
      <button key={t} className="btn" aria-pressed={t === on} onClick={() => setTrack(t)}>{t === "all" ? "All" : TRACKS[t]}</button>))}</div>}
    {shown.map(n => <article key={n.id} className="plain">{n.id === open
      ? <Editor note={n} onClose={() => setOpen(o => (o === n.id ? null : o))} />
      : <>
        {n.title && <h2>{n.title}</h2>}<p>{n.body}</p>
        <footer>
          <Link href={items[n.lesson].href}>{items[n.lesson].title}</Link>
          <span>{nice(todayIn("Asia/Kolkata", n.created))}{n.pinned && ", pinned"}{n.unsaved && ", not saved"}</span>
          <button className="link" onClick={() => setOpen(n.id)}>Edit</button>
          <button className="link" onClick={() => deleteNote(n)}>Delete</button>
        </footer>
      </>}</article>)}
    {!shown.length && <p role="status">No notes match that.</p>}
  </>;
}
