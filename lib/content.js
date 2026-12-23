// All study content. Keep ids stable: saved progress points to them.
// Inline code in text uses `backticks`. Lesson fields: id, track, title, mins, idea, points, code, trap, tryit, qa.
const R = String.raw;
export const LESSONS = [
{id:"closures",track:"js",title:"Closures",mins:30,
idea:"A function remembers the variables from the place where it was created, even after that outer function has finished.",
points:["Each call of the outer function creates a fresh set of variables.","The inner function keeps a live link to the variable, not a copy of its value.","Used for private data, counters, debounce, memoize and React hooks."],
code:R`function counter() {
  let n = 0;              // private
  return { inc: () => ++n, get: () => n };
}
const a = counter(), b = counter();
a.inc(); a.inc(); b.inc();
console.log(a.get(), b.get()); // 2 1`,
trap:"`for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` prints 3 3 3, because all three callbacks share one `i`. With `let`, each loop gets its own `i`, so it prints 0 1 2.",
tryit:"Write `once(fn)`: it runs `fn` the first time and returns that same result on every later call.",
qa:[["What is a closure?","A function together with the variables around it at the time it was created. It can still use them after the outer function returns."],
["How can a closure cause a memory leak?","As long as the inner function is reachable (say, an event listener never removed), the variables it uses can't be garbage collected. Remove the listener or drop the reference."],
["What is a stale closure in React?","An effect or callback that still sees state from an old render. Fix it with the right dependencies or a functional update: `setCount(c => c + 1)`."]]},

{id:"event-loop",track:"js",title:"Event loop",mins:30,
idea:"JavaScript runs one thing at a time. Waiting work goes into queues, and the event loop picks the next job when the call stack is empty.",
points:["Order: current sync code, then all microtasks, then one macrotask, then repeat.","Microtasks: promise callbacks, code after `await`, `queueMicrotask`.","Macrotasks: `setTimeout`, I/O, clicks.","The browser can repaint between macrotasks, so a long sync loop freezes the page."],
code:R`console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
(async () => {
  console.log("D");
  await null;
  console.log("E");
})();
console.log("F");
// A D F C E B`,
trap:"Code in an `async` function before the first `await` runs immediately, not later. That is why D comes before F.",
tryit:"Cover the answer above and predict the order. Then put a `setTimeout` inside the `.then` and predict again.",
qa:[["Why does a promise run before `setTimeout(fn, 0)`?","Promise callbacks are microtasks. All microtasks run before the next macrotask, and timers are macrotasks."],
["Can microtasks block the page?","Yes. If a microtask keeps adding more microtasks, the queue never empties, so timers and painting never get a turn."],
["How do you handle a heavy calculation?","Split it into chunks with `setTimeout`, or move it to a Web Worker (browser) or worker thread (Node)."]]},

{id:"promises",track:"js",title:"Promises and async/await",mins:30,
idea:"A promise is a value that will arrive later. It settles only once: fulfilled or rejected.",
points:["`Promise.all`: rejects as soon as one fails. Use it when you need every result.","`Promise.allSettled`: waits for all and reports each one. Good for bulk sending.","`Promise.race`: first to settle wins. `Promise.any`: first to succeed wins.","`await` one by one is slow when the calls don't depend on each other."],
code:R`// slow: one after another
const user = await getUser(id);
const jobs = await getJobs(id);

// fast: both start together
const [u, j] = await Promise.all([getUser(id), getJobs(id)]);

// keep the successes even if some fail
const res = await Promise.allSettled(emails.map(send));
const failed = res.filter(r => r.status === "rejected");`,
trap:"`fetch` does not reject on 404 or 500, only on network failure. Check `res.ok` yourself.",
tryit:"Write `retry(fn, times, delay)` that calls an async function again when it fails.",
qa:[["`all` or `allSettled` for sending 100 emails?","`allSettled`, so one failure doesn't hide the other 99 results. For large lists, also limit how many run at once."],
["Does `Promise.all` cancel the rest when one fails?","No. It rejects right away, but the others keep running. To cancel a fetch, use `AbortController`."],
["Why does `forEach` with `async` not wait?","`forEach` ignores the returned promises. Use `for...of` for one by one, or `Promise.all(list.map(...))` for parallel."]]},

{id:"this-keyword",track:"js",title:"this, call, apply, bind",mins:25,
idea:"For a normal function, `this` depends on how it is called, not where it is written. Arrow functions take `this` from the surrounding code.",
points:["`obj.fn()`: `this` is `obj`.","`fn()`: `undefined` in strict mode, the global object otherwise.","`new Fn()`: `this` is the new object.","`call(ctx, a, b)` and `apply(ctx, [a, b])` run now. `bind(ctx)` returns a new function for later."],
code:R`const user = {
  name: "Asha",
  normal() { return this.name; },
  later() { return [1].map(() => this.name)[0]; }
};
user.normal();                // "Asha"
user.later();                 // "Asha" (arrow uses later's this)
const f = user.normal;
f.call({ name: "Ravi" });     // "Ravi"
f.bind(user)();               // "Asha"`,
trap:"Passing `user.normal` as a callback loses `this`. Pass `() => user.normal()` or `user.normal.bind(user)`.",
tryit:"Write your own `myBind` on `Function.prototype` that also supports extra arguments.",
qa:[["Can you change an arrow function's `this` with `call`?","No. Arrows have no `this` of their own, so call, apply and bind can't change it."],
["Difference between call and apply?","Only how arguments are passed: call takes them one by one, apply takes an array."],
["What happens if you bind twice?","The first bind wins. A bound function's `this` can't be bound again."]]},

{id:"debounce-throttle",track:"js",title:"Debounce and throttle",mins:30,
idea:"Both limit how often a function runs. Debounce waits for a pause. Throttle runs at most once per time window.",
points:["Debounce: search box, autosave, resize end.","Throttle: scroll tracking, dragging, a button that must not fire rapidly.","Both work because of closures: the timer is remembered between calls.","Asked very often in product company machine rounds. Be able to write both without help."],
code:R`function debounce(fn, ms) {
  let t;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  };
}
function throttle(fn, ms) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn.apply(this, args); }
  };
}`,
trap:"In React, creating `debounce(...)` directly in the component body makes a new timer each render, so it stops debouncing. Keep it in `useMemo` or `useRef`, or debounce the value in an effect.",
tryit:"Add a `cancel()` method to debounce. Then write both again from an empty file.",
qa:[["Which one for a search box?","Debounce, usually around 300 ms, so you call the API after the user stops typing."],
["Debounce is there but old results still appear. Why?","Responses can come back out of order. Cancel the old request with `AbortController` or ignore outdated responses."],
["What is a leading debounce?","It runs on the first call, then ignores calls until things go quiet. Useful against double clicks."]]},

{id:"scope-hoisting",track:"js",title:"Scope, hoisting and equality",mins:20,
idea:"Before code runs, JavaScript sets up all declarations. `var` starts as `undefined`; `let` and `const` exist but can't be used until their line runs.",
points:["`var` is function scoped. `let` and `const` are block scoped.","The gap before a `let` line is the temporal dead zone: using it throws a ReferenceError.","Function declarations are hoisted fully. Function expressions are not.","`const` stops reassignment, not changes inside the object."],
code:R`console.log(a);  // undefined
var a = 1;

hi();            // works
function hi() {}

// console.log(b); -> ReferenceError
let b = 2;

const o = { x: 1 };
o.x = 5;         // allowed
[] == false;     // true, == converts types
NaN === NaN;     // false, use Number.isNaN`,
trap:"`{...obj}` is a shallow copy. Nested objects are still shared. Use `structuredClone(obj)` for a deep copy.",
tryit:"Explain aloud why `typeof null` is `\"object\"` and how you would check for null safely.",
qa:[["Are `let` and `const` hoisted?","Yes, but they stay uninitialised until their line runs. Using them earlier throws."],
["`??` versus `||`?","`||` falls back for any falsy value, including 0 and empty string. `??` falls back only for null and undefined."],
["When is `==` reasonable?","`x == null` checks for both null and undefined. Otherwise use `===`."]]},

{id:"use-effect",track:"react",title:"useEffect done right",mins:30,
idea:"An effect connects your component to something outside React: a request, a timer, a subscription. It is not for calculating values.",
points:["No array: runs after every render. `[]`: after mount. `[x]`: after mount and when x changes.","Cleanup runs before the next effect and on unmount.","If a value can be worked out from props or state, work it out during render.","In development, Strict Mode mounts twice to expose missing cleanup."],
code:R`useEffect(() => {
  const c = new AbortController();
  fetch("/api/jobs?q=" + encodeURIComponent(q), { signal: c.signal })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(setJobs)
    .catch(e => { if (e.name !== "AbortError") setError(e); });
  return () => c.abort();   // cancels the old request
}, [q]);`,
trap:"An object or function created during render is new every time. Put it in the dependency array and the effect runs on every render.",
tryit:"Write `useDebouncedValue(value, ms)` using one state and one effect.",
qa:[["Why is there a race condition when fetching in effects?","An older, slower response can arrive after a newer one and overwrite it. Abort or ignore the old request in cleanup."],
["`useEffect` versus `useLayoutEffect`?","`useLayoutEffect` runs before the browser paints. Use it only to measure or adjust layout without flicker."],
["When do you not need an effect?","For derived values and for things caused by a click. Calculate during render, or do the work in the event handler."]]},

{id:"re-renders",track:"react",title:"Why components re-render",mins:30,
idea:"A component re-renders when its state changes, its parent renders, or a context it reads changes. Rendering means calling your function; the DOM only changes where the result differs.",
points:["Props changing is not itself the trigger. The parent rendering is.","React compares the new tree with the old one: this is reconciliation.","`key` tells React which list item is which.","State updates are batched, so several `set` calls give one render."],
code:R`function Bad() {
  const [n, setN] = useState(0);
  const add = () => { setN(n + 1); setN(n + 1); };         // +1
  return <button onClick={add}>{n}</button>;
}
function Good() {
  const [n, setN] = useState(0);
  const add = () => { setN(c => c + 1); setN(c => c + 1); }; // +2
  return <button onClick={add}>{n}</button>;
}`,
trap:"Using the array index as `key` breaks lists that reorder, insert or delete: input text and state can stick to the wrong row. Use a stable id.",
tryit:"Explain how changing a component's `key` can reset a form.",
qa:[["Does a re-render always update the DOM?","No. React calls the function, compares results, and touches only what changed."],
["How do you find slow renders?","React DevTools Profiler: record an action, see what rendered, how long it took and why."],
["First fix before adding memo?","Move state closer to where it is used, or pass slow parts as `children`, so fewer components render."]]},

{id:"memoization",track:"react",title:"memo, useMemo, useCallback",mins:25,
idea:"These skip repeated work. They only help when the work is expensive or when a stable reference matters.",
points:["`React.memo`: skips rendering when props are shallowly equal.","`useMemo`: remembers a calculated value.","`useCallback`: remembers a function. Mostly useful when passing it to a memoized child.","React Compiler can add much of this automatically, but interviewers still ask how it works."],
code:R`const Row = React.memo(function Row({ item, onPick }) {
  return <li onClick={() => onPick(item.id)}>{item.name}</li>;
});

function List({ items, q }) {
  const [picked, setPicked] = useState(null);
  const shown = useMemo(
    () => items.filter(i => i.name.includes(q)), [items, q]);
  const onPick = useCallback(id => setPicked(id), []);
  return <ul>{shown.map(i =>
    <Row key={i.id} item={i} onPick={onPick} />)}</ul>;
}`,
trap:"`<Row style={{color:\"red\"}} />` defeats memo, because the style object is new on every render.",
tryit:"Your table has 10,000 rows and is slow. List three fixes in the order you'd try them.",
qa:[["Why not memoize everything?","It costs memory and comparison time and makes code harder to read. Measure first."],
["Is `useCallback(fn, deps)` the same as `useMemo(() => fn, deps)`?","Yes, they do the same thing."],
["How do you render 10,000 rows?","Paginate or virtualise, so only visible rows are in the DOM. Memo alone doesn't fix the DOM size."]]},

{id:"state-custom-hooks",track:"react",title:"State choices and custom hooks",mins:25,
idea:"Keep state as close as possible to where it is used. Pull repeated stateful logic into a custom hook.",
points:["Local UI state: `useState`, or `useReducer` when updates are linked.","Server data: a library like TanStack Query handles caching, retries and refetching.","Context: good for rarely changing values such as theme or user.","Custom hooks share logic, not state. Each caller gets its own state."],
code:R`function useLocalStorage(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s === null ? initial : JSON.parse(s);
    } catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  }, [key, v]);
  return [v, setV];
}`,
trap:"Every component reading a context re-renders when its value changes. `value={{user, setUser}}` is a new object each render, so memoize it or split the context.",
tryit:"The hook above causes trouble with server rendering in Next.js. Say why, then fix it.",
qa:[["Context or Redux?","Context passes values down; it isn't a full state manager. For large, often-changing shared state, a store with selectors re-renders less."],
["When `useReducer`?","When several values change together or the next state depends on the current one in many ways."],
["What are the rules of hooks?","Call them at the top level of a component or hook, never in loops or conditions. React matches hooks by call order."]]},

{id:"next-rendering",track:"react",title:"CSR, SSR, SSG and ISR",mins:30,
idea:"The question is when and where the HTML is made: in the browser, per request, at build time, or at build time with refreshes.",
points:["CSR: built in the browser. Fine for dashboards behind login.","SSR: HTML per request. Fresh and personal, but uses the server each time.","SSG: HTML at build time. Fastest. Good for docs and marketing.","ISR: static, refreshed after a set time or on demand. Good for job listings."],
code:R`// app/jobs/[id]/page.js (App Router)
export const revalidate = 60;      // ISR: refresh at most every 60s

export default async function Page({ params }) {
  const { id } = await params;     // params is a promise since Next 15
  const res = await fetch("https://api.example.com/jobs/" + id);
  if (!res.ok) throw new Error("Failed to load");
  const job = await res.json();
  return <h1>{job.title}</h1>;
}`,
trap:"Hydration errors happen when server HTML and the first browser render differ. Usual causes: `Date.now()`, `Math.random()` or reading `window` during render.",
tryit:"Choose a rendering mode for: landing page, public job page, recruiter dashboard, live interview screen. Give one reason each.",
qa:[["What is hydration?","React attaches event handlers to HTML that the server already sent, making it interactive."],
["With ISR, what does a visitor see just after the time expires?","Usually the old page once, while a new one is built in the background. Later visitors get the new page."],
["Is SSR always faster than CSR?","No. Content often appears sooner, but a slow data call delays the first byte. Streaming with Suspense helps."]]},

{id:"server-components",track:"react",title:"Server and client components",mins:30,
idea:"In the App Router, components run on the server by default and send no component JavaScript to the browser. Add `\"use client\"` only where you need interaction.",
points:["Server: can read the database and secrets. Can't use state, effects or click handlers.","Client: state, effects and browser APIs. It is still pre-rendered to HTML on the server.","`\"use client\"` marks a boundary: files imported below it are client code too.","Props from server to client must be serialisable. Normal functions can't be passed."],
code:R`// page.js: server component
import LikeButton from "./LikeButton";
export default async function Page() {
  const post = await db.post.findFirst();
  return <article><h1>{post.title}</h1>
    <LikeButton postId={post.id} /></article>;
}

// LikeButton.js: client component
"use client";
import { useState } from "react";
export default function LikeButton({ postId }) {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(true)}>
    {liked ? "Liked" : "Like"}</button>;
}`,
trap:"Putting `\"use client\"` at the top of the page makes everything it imports client code. Push it down to the small interactive part.",
tryit:"Can a client component show a server component inside it? Work out how using `children`.",
qa:[["Are server components the same as SSR?","No. SSR makes HTML for the first load, and client components still hydrate. Server components never ship their code to the browser."],
["What is a Server Action?","A server function that a form or client code can call. Treat it as a public endpoint: check auth and validate input."],
["How do you keep secrets out of the browser?","Use them only in server code and never prefix them with `NEXT_PUBLIC_`."]]},

{id:"node-event-loop",track:"node",title:"How Node handles many requests",mins:30,
idea:"Your JavaScript runs on one thread. Waiting on the network or disk happens elsewhere, so that thread stays free for other requests.",
points:["Phases: timers, pending, poll (I/O), check (`setImmediate`), close.","`process.nextTick` runs before promise callbacks, and both run between callbacks.","File access, `dns.lookup` and `crypto.pbkdf2` use a thread pool, 4 threads by default.","CPU work blocks everyone. Use `worker_threads`. To use all cores, run more processes."],
code:R`const fs = require("fs");
fs.readFile(__filename, () => {
  setTimeout(() => console.log("timeout"), 0);
  setImmediate(() => console.log("immediate"));
  process.nextTick(() => console.log("tick"));
  Promise.resolve().then(() => console.log("promise"));
});
// tick, promise, immediate, timeout`,
trap:"A large `JSON.parse`, a `readFileSync` or a bad regex inside a request handler freezes every user, not just one.",
tryit:"Explain in 60 seconds: how can one thread serve thousands of users?",
qa:[["Cluster versus worker threads?","Cluster: separate processes, each with its own memory, to handle more requests. Workers: threads in one process, for CPU-heavy jobs."],
["Why use streams?","They process data piece by piece, so a 2 GB file doesn't sit in memory. `pipeline()` also handles errors and backpressure."],
["What is backpressure?","The reader is faster than the writer. Streams pause reading until the writer catches up."]]},

{id:"express-middleware",track:"node",title:"Express middleware and errors",mins:25,
idea:"A request passes through a line of functions. Each one replies or calls `next()`.",
points:["Order matters: body parser and auth first, routes next, error handler last.","An error handler has exactly four arguments: `(err, req, res, next)`.","Express 5 catches rejected async handlers. Express 4 does not, so you wrap them.","Keep layers apart: route, controller, service, data access."],
code:R`// needed in Express 4
const wrap = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.use(express.json({ limit: "100kb" }));

app.get("/jobs/:id", wrap(async (req, res) => {
  const job = await Job.findByPk(req.params.id);
  if (!job) return res.status(404).json({ error: "Not found" });
  res.json(job);
}));

app.use((err, req, res, next) => {     // last, 4 arguments
  console.error(err);
  res.status(err.status || 500).json({ error: "Something went wrong" });
});`,
trap:"Forgetting `return` after sending a response lets the code continue and send again: \"Cannot set headers after they are sent\".",
tryit:"Write middleware that logs method, URL, status and time taken. Hint: `res.on(\"finish\", ...)`.",
qa:[["401 versus 403?","401: we don't know who you are. 403: we know you, but you're not allowed."],
["PUT versus PATCH?","PUT replaces the whole resource and is idempotent. PATCH changes part of it."],
["What is graceful shutdown?","On SIGTERM: stop taking new requests, finish current ones, close DB and Kafka connections, then exit."]]},

{id:"auth-jwt",track:"node",title:"Auth: sessions, JWT, passwords",mins:30,
idea:"Authentication is who you are. Authorisation is what you may do. A JWT is a signed note the server can check without a lookup.",
points:["Session: id in a cookie, data on the server. Easy to log out.","JWT: data in the token. Signed, not encrypted, so never put secrets in it.","Common setup: short access token (about 15 min) plus a refresh token that can be cancelled.","Store passwords with bcrypt or Argon2, never plain or fast hashes."],
code:R`function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET,
      { algorithms: ["HS256"] });
    next();
  } catch {
    res.status(401).json({ error: "Please log in" });
  }
}
const allow = role => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: "Not allowed" });`,
trap:"Checking only that the user is logged in. Also check that this record belongs to them, or anyone can change the id in the URL and see other people's data.",
tryit:"Draw the refresh token flow: login, expired access token, refresh, logout.",
qa:[["Where should the browser keep tokens?","An `httpOnly`, `Secure`, `SameSite` cookie is safer against XSS than localStorage. Cookies need CSRF protection."],
["How do you log out a JWT user?","Keep access tokens short and delete the refresh token. For instant logout, keep a blocklist in Redis until the token expires."],
["Why is bcrypt slow on purpose?","So that guessing billions of passwords from a leaked database is impractical. The salt makes equal passwords hash differently."]]},

{id:"redis-caching",track:"node",title:"Caching with Redis",mins:25,
idea:"Keep frequently read data in memory so the database does less work. The hard part is keeping it correct.",
points:["Cache-aside: check Redis, on a miss read PostgreSQL, save to Redis with an expiry.","On update: change the database first, then delete the cache key.","Always set a TTL, so mistakes fix themselves.","If Redis is down, fall back to the database."],
code:R`async function getJob(id) {
  const key = "job:" + id;
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);

  const job = await Job.findByPk(id);
  if (job) await redis.set(key, JSON.stringify(job), "EX", 300); // ioredis
  return job;
}
async function updateJob(id, data) {
  await Job.update(data, { where: { id } });
  await redis.del("job:" + id);
}`,
trap:"Cache stampede: a popular key expires and hundreds of requests hit the database together. Use a short lock, or add random seconds to the TTL.",
tryit:"Design a rate limiter with Redis: 100 requests per minute per user. Which commands and which key?",
qa:[["Why delete the key instead of updating it?","Two updates at once can write the cache in the wrong order. Deleting lets the next read load the true value."],
["What should not be cached?","Data that must be exact right now, such as a balance at payment time, and data that is rarely read again."],
["What is an eviction policy?","What Redis removes when memory is full. For a cache, `allkeys-lru` is common: least recently used goes first."]]},

{id:"kafka-reliability",track:"node",title:"Kafka: failures, retries, duplicates",mins:35,
idea:"You use Kafka at work, so expect deep questions. Main fact: with the usual setup, a message can arrive more than once, so consumers must be safe to run twice.",
points:["Topic, split into partitions. Order is kept only inside one partition.","The same key goes to the same partition. In a group, each partition is read by one consumer.","At-least-once: do the work, then commit the offset.","Failed messages: retry with a delay, then move to a dead letter topic."],
code:R`// kafkajs style: safe to run twice
await consumer.run({
  eachMessage: async ({ message }) => {
    const { eventId, to, body } = JSON.parse(message.value.toString());
    const [, created] = await SentLog.findOrCreate({
      where: { eventId }          // unique column
    });
    if (!created) return;         // already handled
    await sendEmail(to, body);
  }
});`,
trap:"The code above has a gap: a crash after saving the log but before sending means the email is never sent. Fix: store a status (pending, sent), retry pending ones, and pass an idempotency key to the provider if it supports one.",
tryit:"Say in 2 minutes how your bulk email or WhatsApp sender works, and what happens when the provider is down for 10 minutes.",
qa:[["Why Kafka instead of direct API calls?","The sender doesn't wait, spikes are absorbed, several services can read the same event, and messages can be replayed."],
["6 partitions and 8 consumers in a group?","Two consumers sit idle. Partitions set the maximum parallelism in a group."],
["What is consumer lag?","How far behind the consumer is. If it keeps growing, add consumers (up to the partition count) or make processing faster."],
["What is the outbox pattern?","Save the event in the same database transaction as the data. A separate process then publishes it, so neither is lost."]]},

{id:"sql-joins",track:"sql",title:"Joins and GROUP BY",mins:30,
idea:"A join matches rows from two tables. The join type decides what happens to rows with no match.",
points:["INNER: only matches. LEFT: all left rows, NULL where there is no match.","`WHERE` filters rows before grouping. `HAVING` filters groups after.","`COUNT(*)` counts rows. `COUNT(col)` skips NULLs.","Logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT."],
code:R`-- every job with its number of selected candidates, even zero
SELECT j.id, j.title, COUNT(a.id) AS selected
FROM jobs j
LEFT JOIN applications a
  ON a.job_id = j.id AND a.status = 'selected'
GROUP BY j.id, j.title
ORDER BY selected DESC;

-- candidates who never applied
SELECT c.* FROM candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM applications a WHERE a.candidate_id = c.id);`,
trap:"Moving `a.status = 'selected'` from ON to WHERE removes the jobs with zero matches. The LEFT JOIN then behaves like an INNER JOIN.",
tryit:"Find emails that appear more than once in `candidates`, with the count.",
qa:[["Why avoid `NOT IN` with a subquery?","If the subquery returns even one NULL, `NOT IN` returns no rows. `NOT EXISTS` is safe."],
["Why is my SUM too high after a join?","The join repeated rows (one to many). Aggregate in a subquery first, then join."],
["UNION versus UNION ALL?","UNION removes duplicates, which costs extra work. Use UNION ALL when duplicates are fine or impossible."]]},

{id:"sql-indexes",track:"sql",title:"PostgreSQL indexes",mins:30,
idea:"An index is a sorted shortcut to rows, like the index of a book. Reads get faster; writes get a bit slower.",
points:["B-tree is the default: good for `=`, `<`, `>`, `BETWEEN` and `ORDER BY`.","Index `(a, b)` works well for `a` and for `a` plus `b`, but usually not for `b` alone.","Put equality columns first, then the range or sort column.","GIN is for JSONB, arrays and full-text search. Partial indexes cover only some rows."],
code:R`-- query: WHERE job_id = $1 ORDER BY created_at DESC LIMIT 20
CREATE INDEX CONCURRENTLY idx_app_job_created
  ON applications (job_id, created_at DESC);

-- only the rows you search
CREATE INDEX idx_pending ON interviews (scheduled_at)
  WHERE status = 'pending';

-- needed for WHERE lower(email) = $1
CREATE INDEX idx_email_lower ON users (lower(email));`,
trap:"PostgreSQL does not index foreign key columns automatically. Only primary keys and unique constraints get an index.",
tryit:"Which index suits `WHERE status = 'active' AND created_at > now() - interval '7 days'`? Explain the column order.",
qa:[["Why might Postgres ignore your index?","The table is small, the query returns a large share of rows, a function wraps the column, types don't match, or statistics are old (run `ANALYZE`)."],
["Does `LIKE '%dev%'` use a B-tree?","No, because the start is unknown. Use a trigram GIN index (`pg_trgm`) or full-text search."],
["Why CONCURRENTLY?","A normal `CREATE INDEX` blocks writes. CONCURRENTLY lets writes continue but is slower and can't run inside a transaction."]]},

{id:"sql-transactions",track:"sql",title:"Transactions and locks",mins:30,
idea:"A transaction makes several changes succeed or fail together. Isolation decides what parallel transactions can see.",
points:["ACID: atomic, consistent, isolated, durable.","PostgreSQL's default is Read Committed: each statement sees data committed before it started.","Repeatable Read: one snapshot for the whole transaction. Serializable: strictest, and you must retry on failure.","MVCC: readers don't block writers, because updates create new row versions."],
code:R`BEGIN;
SELECT seats FROM slots WHERE id = 7 FOR UPDATE;  -- lock the row
UPDATE slots SET seats = seats - 1 WHERE id = 7;
INSERT INTO bookings (slot_id, user_id) VALUES (7, 42);
COMMIT;

-- often simpler: one atomic statement
UPDATE slots SET seats = seats - 1
WHERE id = 7 AND seats > 0
RETURNING seats;      -- no row returned = slot is full`,
trap:"Read the value in Node, subtract, then write it back: two users can both take the last slot. This is a lost update. Lock the row or use the atomic UPDATE.",
tryit:"Two candidates book the same interview slot at the same moment. Give two ways to stop it.",
qa:[["What is a deadlock?","Two transactions each wait for the other's lock. Postgres cancels one. Prevent it by locking rows in the same order, and retry."],
["Optimistic versus pessimistic locking?","Pessimistic: lock first (`FOR UPDATE`). Optimistic: check a version column when saving and retry if it changed. Optimistic suits rare conflicts."],
["Why keep transactions short?","Long ones hold locks and stop old row versions being cleaned up. Never call an external API inside one."]]},

{id:"sql-explain",track:"sql",title:"Finding and fixing slow queries",mins:30,
idea:"Don't guess. `EXPLAIN ANALYZE` runs the query and shows where the time goes.",
points:["Seq Scan on a big table with few rows returned: probably a missing index.","Estimated rows far from actual rows: old statistics, run `ANALYZE`.","Large OFFSET is slow, because skipped rows are still read. Use keyset pagination.","N+1: one query for the list, then one per row. Fix with a join or `include` in Sequelize."],
code:R`EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title FROM jobs
WHERE company_id = 5
ORDER BY created_at DESC, id DESC LIMIT 20;

-- next page without OFFSET: pass the last row you saw
SELECT id, title FROM jobs
WHERE company_id = 5
  AND (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
trap:"`EXPLAIN ANALYZE` really runs the statement. For UPDATE or DELETE, wrap it in `BEGIN; ... ROLLBACK;`.",
tryit:"An API got slow this week. Describe your steps from the first check to the fix.",
qa:[["How do you find the slowest queries?","The `pg_stat_statements` extension shows total and average time per query. Start with the highest total time."],
["What does keyset pagination give up?","You can't jump straight to page 50. It suits next/previous and infinite scroll."],
["Why use a connection pool?","Opening a connection is costly and Postgres allows a limited number. A pool reuses them. PgBouncer helps with many app instances."]]},

{id:"sql-window",track:"sql",title:"Window functions and CTEs",mins:30,
idea:"A window function calculates across related rows but keeps every row. GROUP BY squeezes them into one.",
points:["`PARTITION BY` sets the groups; `ORDER BY` sets the order inside each.","Ties: `ROW_NUMBER` 1,2,3. `RANK` 1,1,3. `DENSE_RANK` 1,1,2.","`LAG` and `LEAD` read the previous and next row.","A CTE (`WITH`) names a step, so the query is easier to read."],
code:R`-- latest interview for each candidate
WITH ranked AS (
  SELECT i.*, ROW_NUMBER() OVER (
    PARTITION BY candidate_id
    ORDER BY scheduled_at DESC) AS rn
  FROM interviews i
)
SELECT * FROM ranked WHERE rn = 1;

-- second highest salary, ties handled
SELECT DISTINCT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r
  FROM employees) t
WHERE r = 2;`,
trap:"You can't write `WHERE rn = 1` in the same SELECT, because window functions run after WHERE. Wrap it in a CTE or subquery.",
tryit:"Get the top 3 highest paid employees in each department.",
qa:[["RANK versus DENSE_RANK?","After a tie, RANK leaves a gap (1,1,3) and DENSE_RANK doesn't (1,1,2)."],
["How do you make a running total?","`SUM(amount) OVER (ORDER BY created_at, id)`."],
["What is a recursive CTE for?","Tree data, such as a manager hierarchy or nested comments."]]},

{id:"polyfills",track:"js",title:"Write it yourself: map, Promise.all, deep clone",mins:35,
idea:"Product companies ask you to rebuild built-in functions. It tests whether you know how they behave, not just how to use them.",
points:["Most asked: map, filter, reduce, bind, debounce, `Promise.all`, flatten, deep clone, event emitter.","Say the edge cases first: empty input, errors, order of results.","`Promise.all` keeps input order, not finish order.","Practise without autocomplete."],
code:R`Array.prototype.myMap = function (fn, ctx) {
  const out = new Array(this.length);
  for (let i = 0; i < this.length; i++)
    if (i in this) out[i] = fn.call(ctx, this[i], i, this);
  return out;
};

function promiseAll(list) {
  return new Promise((resolve, reject) => {
    const items = [...list], out = [];
    let left = items.length;
    if (!left) return resolve(out);
    items.forEach((p, i) =>
      Promise.resolve(p).then(v => {
        out[i] = v;                   // keep order
        if (--left === 0) resolve(out);
      }, reject));
  });
}`,
trap:"In `promiseAll`, checking `out.length === items.length` is wrong: if the last one finishes first, length is already full. Count down instead.",
tryit:"From an empty file, write `flatten(arr, depth)` and an `EventEmitter` with on, off and emit.",
qa:[["How do you deep clone an object?","`structuredClone` handles nested data, dates and circular links, but not functions. By hand: recursion plus a WeakMap for circular links."],
["What is wrong with `JSON.parse(JSON.stringify(x))`?","It drops undefined and functions, turns dates into strings, and throws on circular links."],
["What does `Promise.all([])` give?","It fulfils with an empty array. People often forget this case and the promise never settles."]]},

{id:"next-caching",track:"react",title:"Next.js caching and page speed",mins:30,
idea:"Next.js can store data and pages to avoid repeated work. Defaults have changed between versions, so say which version you mean.",
points:["Next 14 cached `fetch` by default. Next 15 does not. Next 16 adds opt-in Cache Components with `\"use cache\"`.","After a change, call `revalidatePath` or `revalidateTag` to refresh stored data.","Core Web Vitals: LCP (main content under 2.5 s), INP (response under 200 ms), CLS (layout shift under 0.1).","Quick wins: `next/image`, `next/font`, dynamic import of heavy parts, less client JavaScript."],
code:R`// opt in to caching for one request
const res = await fetch(url, { next: { revalidate: 300 } });

// after saving, refresh the page
"use server";
import { revalidatePath } from "next/cache";
export async function saveJob(formData) {
  // check login and validate input here
  await db.job.create({ data: { title: formData.get("title") } });
  revalidatePath("/jobs");
}

// load a heavy chart only when needed
const Chart = dynamic(() => import("./Chart"), {
  loading: () => <p>Loading chart</p>
});`,
trap:"Caching a page that shows personal data can leak it between users. Anything that depends on cookies must be per request.",
tryit:"A page has a slow LCP. List what you would check, in order.",
qa:[["How do you make a big bundle smaller?","Run the bundle analyser, load heavy parts with dynamic import, replace large libraries, and move `\"use client\"` lower."],
["What usually causes CLS?","Images or ads without a set size, late-loading fonts, and content inserted above what the user is reading."],
["Why does `next/image` help?","It serves the right size and modern formats, lazy loads by default and reserves space to avoid layout shift."]]},

{id:"build-autocomplete",track:"build",title:"Build: autocomplete search",mins:75,
idea:"A classic machine coding round. Set a timer for 75 minutes and use plain React.",
points:["Text input with results from any API or a fake async function.","Debounce typing by 300 ms and ignore outdated responses.","Show loading, empty and error states.","Up, Down, Enter and Escape keys work. Clicking outside closes the list."],
code:"",trap:"Using `onClick` on an item together with `onBlur` on the input: blur closes the list first, so the click never lands. Use `onMouseDown` with `preventDefault()`.",
tryit:"Bonus: cache earlier searches in a `Map`, and highlight the matching text.",
qa:[["How would you make it accessible?","Use the combobox pattern: `role=\"combobox\"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `role=\"listbox\"` with options."]]},

{id:"build-table",track:"build",title:"Build: table with paging, sort, filter",mins:75,
idea:"Tests how you organise state. Set a timer for 75 minutes.",
points:["At least 100 rows of data, 10 per page.","Sort by clicking a column: up, down, off.","Search filter that returns to page 1.","Page buttons with correct disabled states."],
code:"",trap:"Storing filtered rows in state. Store only the search text, sort and page; calculate the visible rows from them.",
tryit:"Bonus: keep page, sort and search in the URL, so refresh and sharing work.",
qa:[["When should paging move to the server?","When the data is too big to send at once or changes often. Then sorting and filtering must be done on the server too."]]},

{id:"build-comments",track:"build",title:"Build: nested comments",mins:75,
idea:"Tests recursion and updating nested data without mutation. Set a timer for 75 minutes.",
points:["Show comments with replies at any depth.","Add, edit and delete a comment.","Collapse and expand a thread.","Never mutate state."],
code:"",trap:"A deeply nested tree is painful to update. Store comments by id with a list of child ids, and updates become simple.",
tryit:"Bonus: design the PostgreSQL table for it and write the query that loads one full thread.",
qa:[["How would you store this in PostgreSQL?","A `comments` table with a `parent_id` that points to the same table. Load a thread with a recursive CTE."]]},

{id:"design-notifications",track:"build",title:"Design: notification system",mins:75,
idea:"You have real experience here, so make this your strongest design answer. Speak it aloud for 35 minutes, then review.",
points:["Ask first: which channels, how many per day, how fast, what if one fails?","Flow: API, Kafka, a worker per channel, provider, status saved in PostgreSQL.","Cover: retries, dead letter topic, duplicates, user opt-out, provider rate limits.","Separate urgent messages (OTP) from bulk ones, so bulk can't delay them."],
code:"",trap:"Drawing boxes before asking about scale and requirements. Spend the first 5 minutes on questions.",
tryit:"Then do two smaller ones in 15 minutes each: URL shortener and rate limiter.",
qa:[["A provider is down for 10 minutes. What happens?","Messages wait in Kafka, workers retry with growing delays, a circuit breaker stops useless calls, and you can switch to a second provider."],
["How do you send 1 million messages fairly?","Split into batches, use many partitions, limit the rate per provider and per customer, and keep urgent traffic on its own topic."]]}
];

// [LeetCode number, slug, title, E/M, pattern, hint]
export const DSA = [
[1,"two-sum","Two Sum","E","Hash map","Store each number's index. Look for target minus the current number."],
[242,"valid-anagram","Valid Anagram","E","Hash map","Count letters in one string, subtract with the other."],
[217,"contains-duplicate","Contains Duplicate","E","Hash set","Stop as soon as a number is already in the set."],
[49,"group-anagrams","Group Anagrams","M","Hash map","Words with the same sorted letters share one key."],
[121,"best-time-to-buy-and-sell-stock","Best Time to Buy and Sell Stock","E","Running minimum","Track the lowest price so far and the best profit."],
[238,"product-of-array-except-self","Product of Array Except Self","M","Prefix and suffix","Multiply everything on the left, then everything on the right."],
[347,"top-k-frequent-elements","Top K Frequent Elements","M","Bucket sort","Count, then put numbers in buckets by frequency."],
[125,"valid-palindrome","Valid Palindrome","E","Two pointers","Move in from both ends and skip symbols."],
[167,"two-sum-ii-input-array-is-sorted","Two Sum II","M","Two pointers","Sum too big: move right pointer. Too small: move left."],
[15,"3sum","3Sum","M","Sort + two pointers","Fix one number, then solve Two Sum II. Skip duplicates."],
[11,"container-with-most-water","Container With Most Water","M","Two pointers","Always move the shorter side."],
[128,"longest-consecutive-sequence","Longest Consecutive Sequence","M","Hash set","Start counting only when n - 1 is missing."],
[3,"longest-substring-without-repeating-characters","Longest Substring Without Repeating Characters","M","Sliding window","Grow right. On a repeat, shrink from the left."],
[53,"maximum-subarray","Maximum Subarray","M","Kadane","At each number: extend the old sum or start fresh?"],
[20,"valid-parentheses","Valid Parentheses","E","Stack","Push openers. A closer must match the top."],
[424,"longest-repeating-character-replacement","Longest Repeating Character Replacement","M","Sliding window","Valid while window size minus the top letter count is at most k."],
[155,"min-stack","Min Stack","M","Stack","Save the minimum so far with each item."],
[739,"daily-temperatures","Daily Temperatures","M","Monotonic stack","Keep indexes of days still waiting for a warmer one."],
[704,"binary-search","Binary Search","E","Binary search","Be clear whether your right end is included."],
[33,"search-in-rotated-sorted-array","Search in Rotated Sorted Array","M","Binary search","One half is always sorted. Is the target in it?"],
[206,"reverse-linked-list","Reverse Linked List","E","Linked list","Three pointers: previous, current, next."],
[21,"merge-two-sorted-lists","Merge Two Sorted Lists","E","Linked list","Use a dummy head node."],
[141,"linked-list-cycle","Linked List Cycle","E","Fast and slow","In a loop, the fast pointer catches the slow one."],
[19,"remove-nth-node-from-end-of-list","Remove Nth Node From End","M","Two pointers","Keep a gap of n between two pointers."],
[226,"invert-binary-tree","Invert Binary Tree","E","Tree DFS","Swap the children, then repeat on each."],
[146,"lru-cache","LRU Cache","M","Hash map + linked list","In JavaScript, a Map remembers insertion order. Also learn the linked list way."],
[104,"maximum-depth-of-binary-tree","Maximum Depth of Binary Tree","E","Tree DFS","1 plus the deeper child."],
[102,"binary-tree-level-order-traversal","Binary Tree Level Order Traversal","M","Tree BFS","Use a queue and note its size at each level."],
[98,"validate-binary-search-tree","Validate Binary Search Tree","M","Tree DFS","Pass down an allowed low and high for each node."],
[235,"lowest-common-ancestor-of-a-binary-search-tree","Lowest Common Ancestor of a BST","M","BST","Stop where the two values split to different sides."],
[215,"kth-largest-element-in-an-array","Kth Largest Element in an Array","M","Heap","Keep a min heap of size k. The top is your answer."],
[230,"kth-smallest-element-in-a-bst","Kth Smallest Element in a BST","M","BST","In-order traversal visits values in sorted order."],
[200,"number-of-islands","Number of Islands","M","Grid DFS","On land, count one and sink the whole island."],
[695,"max-area-of-island","Max Area of Island","M","Grid DFS","Same as islands, but return the size."],
[994,"rotting-oranges","Rotting Oranges","M","Multi-source BFS","Start with all rotten oranges in the queue."],
[70,"climbing-stairs","Climbing Stairs","E","1D DP","Ways to n = ways to n-1 plus ways to n-2."],
[133,"clone-graph","Clone Graph","M","Graph DFS","Map each old node to its copy."],
[198,"house-robber","House Robber","M","1D DP","Rob this one plus two back, or skip it."],
[322,"coin-change","Coin Change","M","1D DP","Best for an amount = 1 plus best for amount minus a coin."],
[207,"course-schedule","Course Schedule","M","Topological sort","Take courses with no prerequisites left. Any stuck means a cycle."],
[1143,"longest-common-subsequence","Longest Common Subsequence","M","2D DP","Letters match: diagonal plus 1. Otherwise the best of the two sides."],
[56,"merge-intervals","Merge Intervals","M","Sorting","Sort by start. Overlap: extend the end."]
];

// One list per day. Day 1 is a Wednesday. Numbers are LeetCode problems.
export const PLAN = [
[1,242],
[217,49],
["closures","event-loop"],
["promises","this-keyword","debounce-throttle","scope-hoisting","build-autocomplete"],
[121,238],
[347,125],
[167,15],
[11,128],
[3,53],
["use-effect","re-renders"],
["memoization","state-custom-hooks","next-rendering","server-components","build-table"],
[20,424],
[155,739],
[704,33],
[206,21],
[141,19],
["node-event-loop","express-middleware"],
["auth-jwt","redis-caching","sql-joins","sql-indexes","build-comments"],
[226,146],
[104,102],
[98,235],
[215,230],
[200,695],
["sql-transactions","sql-explain"],
["kafka-reliability","sql-window","polyfills","next-caching","design-notifications"],
[994,70],
[133,198],
[322,207],
[1143,56]
];
