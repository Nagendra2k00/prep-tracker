"use client";
import { useState } from "react";
import Link from "next/link";
import { TRACKS, items, allIds, idsOf, nice, weekday } from "@/lib/items";
import { useStore } from "./Shell";
import { LessonNotes } from "./Notes";

// Turns `code` in study text into <code>.
const rich = s => s.split("`").map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t));
const Bar = ({ n, of }) => <div className="meter"><i style={{ width: (100 * n) / of + "%" }} /></div>;

function Row({ id }) {
  const s = useStore(), x = items[id], { redoOn } = s.get(id), [hint, setHint] = useState(false);
  const dsa = x.track === "dsa", noted = s.notes.filter(n => n.lesson === id).length;
  return (
    <li className={s.isDone(id) ? "done" : ""}>
      <button className="tick" aria-pressed={s.isDone(id)} aria-label={"Done: " + x.title} onClick={() => s.toggle(id)}><i /></button>
      <div className="t">
        {dsa ? <a href={x.href} target="_blank" rel="noreferrer">{x.title}</a> : <Link href={x.href}>{x.title}</Link>}
        <small>{x.meta}{noted > 0 && `, ${noted} ${noted > 1 ? "notes" : "note"}`}{redoOn && ". Redo " + nice(redoOn)}</small>
      </div>
      {dsa && <button className="link" aria-expanded={hint} aria-label={"Hint: " + x.title} onClick={() => setHint(!hint)}>Hint</button>}
      {hint && <div className="hint"><p>{x.hint}</p>
        <button className="btn" onClick={() => s.redo(id)}>{redoOn ? "Clear redo" : "Redo in 2 days"}</button></div>}
    </li>
  );
}
const List = ({ ids }) => <ul className="items">{ids.map(id => <Row key={id} id={id} />)}</ul>;

const kind = date => {
  const w = weekday(date);
  return w === 5 ? "Topics: 1 hour" : w === 6 ? "Topics and a build: 3 hours"
    : w === 0 ? "Timed DSA, then revise mistakes: 3 hours" : "DSA: 1 hour";
};
const missed = s => s.days.filter(d => d.date < s.today).flatMap(d => d.ids)
  .filter(id => !s.isDone(id) && !s.due.includes(id));

export function Dashboard() {
  const s = useStore(), n = allIds.filter(s.isDone).length;
  const i = s.days.findIndex(d => d.date === s.today), day = s.days[i], late = missed(s);
  // What to do now: a due redo, then today's work, then missed work, then the rest of the plan, then extra lessons.
  const next = items[[...s.due, ...(day?.ids || []), ...late, ...s.days.flatMap(d => d.ids), ...allIds]
    .find(id => s.due.includes(id) || !s.isDone(id))];
  return <>
    <section className="hero">
      <div>
        <h1>{day ? `Day ${i + 1} of ${s.days.length}` : s.today < s.days[0].date ? "Starts " + nice(s.days[0].date) : "Plan finished"}</h1>
        <p>{n} of {allIds.length} done</p>
        <Bar n={n} of={allIds.length} />
      </div>
      {next ? <div>
        <p>Up next</p>
        <p className="next">{next.title}</p>
        {next.track === "dsa" ? <a className="btn" href={next.href} target="_blank" rel="noreferrer">Open in LeetCode</a>
          : <Link className="btn" href={next.href}>Start lesson</Link>}
      </div> : <p className="next">Everything is done. Well played.</p>}
    </section>
    {day && <><h2>Today</h2><List ids={day.ids} /></>}
    {s.due.length > 0 && <><h2>Redo now</h2><List ids={s.due} /></>}
    {late.length > 0 && <><h2>Catch up ({late.length})</h2><List ids={late.slice(0, 3)} /></>}
    <Link className="btn more" href="/plan">See full plan</Link>
  </>;
}

export function Plan() {
  const s = useStore(), [picked, setPicked] = useState(null);
  const first = s.days[0], last = s.days[s.days.length - 1];
  const date = picked || (s.today < first.date ? first.date : s.today > last.date ? last.date : s.today);
  const day = s.days.find(d => d.date === date);
  return <>
    <Link className="back" href="/">Home</Link>
    <h1>Full plan</h1>
    <p className="sub">{nice(first.date)} to {nice(last.date)}. Tap a day to see its work.</p>
    <div className="cal">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <span key={d}>{d}</span>)}
      {s.days.map((d, i) => {
        const k = d.ids.filter(s.isDone).length;
        return <button key={d.date} onClick={() => setPicked(d.date)} aria-pressed={d.date === date}
          style={i ? undefined : { gridColumnStart: ((weekday(d.date) + 6) % 7) + 1 }}
          className={(k === d.ids.length ? "full" : k ? "part" : "") + (d.date === s.today ? " today" : "")}
          aria-label={`${nice(d.date)}, ${k} of ${d.ids.length} done`}>{+d.date.slice(8)}</button>;
      })}
    </div>
    <h2>{nice(date)}{date === s.today && " (today)"}</h2>
    <p className="sub">{kind(date)}</p>
    <List ids={day.ids} />
    {items[day.ids[0]].track === "dsa" && <p className="sub">Stuck for 25 minutes? Read the solution, then open Hint and tap Redo in 2 days.</p>}
  </>;
}

export function Learn() {
  const s = useStore(), [find, setFind] = useState(""), word = find.trim().toLowerCase();
  const found = allIds.filter(id => items[id].track !== "dsa" && items[id].title.toLowerCase().includes(word));
  return <>
    <h1>Learn</h1>
    <input type="search" className="search" aria-label="Search lessons" placeholder="Search lessons" value={find} onChange={e => setFind(e.target.value)} />
    {word ? (found.length ? <List ids={found} /> : <p role="status">Nothing found. Try another word.</p>)
      : <ul className="cards">{Object.entries(TRACKS).map(([t, label]) => {
        const ids = idsOf(t), n = ids.filter(s.isDone).length;
        return <li key={t}><Link href={"/topics/" + t}><b>{label}</b><span>{n} of {ids.length} done</span><Bar n={n} of={ids.length} /></Link></li>;
      })}</ul>}
  </>;
}

export function Track({ track }) {
  const s = useStore(), ids = idsOf(track), n = ids.filter(s.isDone).length;
  return <><Link className="back" href="/learn">Learn</Link><h1>{TRACKS[track]}</h1><p className="sub">{n} of {ids.length} completed</p><Bar n={n} of={ids.length} /><List ids={ids} /></>;
}

export function Dsa() {
  const s = useStore(), [show, setShow] = useState("All"), ids = idsOf("dsa"), n = ids.filter(s.isDone).length;
  const tests = { All: () => true, "To do": id => !s.isDone(id), Easy: id => items[id].level === "Easy", Medium: id => items[id].level === "Medium" };
  const shown = ids.filter(tests[show]);
  return <>
    <h1>DSA problems</h1><p className="sub">{n} of {ids.length} solved. Titles open LeetCode.</p><Bar n={n} of={ids.length} />
    <div className="chips">{Object.keys(tests).map(k => <button key={k} className="btn" aria-pressed={k === show} onClick={() => setShow(k)}>{k}</button>)}</div>
    {shown.length ? <List ids={shown} /> : <p>All solved. Redo the ones you found hard.</p>}
  </>;
}

export function Review() {
  const s = useStore(), later = allIds.filter(id => s.get(id).redoOn > s.today);
  return <>
    <h1>Review</h1>
    <h2>Redo now</h2>{s.due.length ? <List ids={s.due} /> : <p className="sub">Nothing due today.</p>}
    {later.length > 0 && <><h2>Coming up</h2><List ids={later} /></>}
  </>;
}

// A piece of code with its explanation underneath.
function Example({ title, code, explain }) {
  const [copied, setCopied] = useState("Copy");
  return (
    <section>
      <div className="head"><h2>{title}</h2><button className="btn" aria-label={"Copy code: " + title} onClick={() =>
        navigator.clipboard.writeText(code).then(() => setCopied("Copied"), () => setCopied("Select and copy"))}>{copied}</button></div>
      <pre tabIndex={0}><code>{code}</code></pre>
      <div className="explain"><h3>What's happening</h3><ul>{explain.map(x => <li key={x}>{rich(x)}</li>)}</ul></div>
    </section>
  );
}

export function Lesson({ id, text }) {
  const s = useStore(), l = { ...items[id], ...text }, done = s.isDone(id), { redoOn } = s.get(id);
  const examples = [...(l.code ? [{ title: "Code", code: l.code, explain: l.explain }] : []), ...l.examples];
  const ids = idsOf(l.track), next = items[ids[ids.indexOf(id) + 1]];
  return (
    <article className="lesson split">
      <div>
        <Link className="back" href={"/topics/" + l.track}>{TRACKS[l.track]}</Link>
        <h1>{l.title}</h1><p className="sub">{l.mins} min</p>
      </div>
      <LessonNotes lesson={id} />
      <div>
      <p className="idea">{rich(l.idea)}</p>
      <div className="pair">
        <section><h2>In detail</h2>{l.detail.map(p => <p key={p}>{rich(p)}</p>)}</section>
        <section><h2>Key points</h2><ul>{l.points.map(p => <li key={p}>{rich(p)}</li>)}</ul></section>
      </div>
      <div className="pair">{examples.map(x => <Example key={x.title} {...x} />)}</div>
      <div className="pair">
        <section><h2>Common mistake</h2><p>{rich(l.trap)}</p></section>
        <section><h2>Try it</h2><p>{rich(l.tryit)}</p></section>
      </div>
      <h2>Interview questions</h2><p className="sub">Answer aloud first, then open.</p>
      {l.qa.map(([q, a]) => <details key={q}><summary>{rich(q)}</summary><p>{rich(a)}</p></details>)}
      <div className="chips">
        <button className="btn main" aria-pressed={done} onClick={() => s.toggle(id)}>{done ? "Completed. Undo" : "Mark as completed"}</button>
        <button className="btn" onClick={() => s.redo(id)}>{redoOn ? `Clear redo (${nice(redoOn)})` : "Redo in 2 days"}</button>
        {next && <Link className="btn" href={next.href}>Next: {next.title}</Link>}
      </div>
      </div>
    </article>
  );
}
