"use client";
import { useRef, useState } from "react";

const sorted = list => [...list].sort((a, b) => b.pinned - a.pinned || (a.created < b.created ? 1 : -1));

// Notes change on screen at once and are saved in the background, one request at a time per note.
export function useNotes(initial, setError) {
  const [notes, setNotes] = useState(initial);
  const [deleted, setDeleted] = useState(null);
  const line = useRef({}), timer = useRef(null);
  const put = note => setNotes(list => [...list.filter(n => n.id !== note.id), note]);

  const send = (method, note, onFail) => {
    line.current[note.id] = (line.current[note.id] || Promise.resolve()).then(async () => {
      try {
        const r = await fetch("/api/notes", {
          method, keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(note),
        });
        if (r.status === 401) { location.href = "/login"; return; }
        if (!r.ok) throw new Error();
        setError("");
      } catch { onFail(); }
    });
  };
  const saveNote = note => {
    const clean = { ...note, unsaved: false };
    put(clean);
    send("PUT", clean, () => {
      setNotes(list => list.map(n => (n === clean ? { ...n, unsaved: true } : n)));
      setError("A note didn't save. Check your connection, then open the note and close it to try again.");
    });
  };
  const deleteNote = note => {
    setNotes(list => list.filter(n => n.id !== note.id));
    setDeleted(note);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDeleted(null), 6000);
    send("DELETE", note, () => { put(note); setDeleted(null); setError("That note wasn't deleted. Try again."); });
  };
  const undoDelete = () => { clearTimeout(timer.current); if (deleted) saveNote(deleted); setDeleted(null); };
  return { notes: sorted(notes), saveNote, deleteNote, deleted, undoDelete };
}
