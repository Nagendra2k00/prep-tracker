// React and Next.js lessons, by id. Titles and times are in ../content.js. Fields are explained in ./index.js.
const R = String.raw;
export default {
"use-effect": {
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
detail:["React renders first, updates the page, and then runs your effect. Think of an effect as \"keep this outside thing in step with these values\". When a value changes, React cleans up the old connection and makes a new one.","Before writing an effect, ask what caused the work. If the user clicked something, do it in the click handler. If it can be calculated from what you already have, calculate it during render. Use an effect only when the work is needed because the component is on screen."],
explain:["The effect runs after the first render and again each time `q` changes, because `[q]` is the dependency list.","`encodeURIComponent` keeps characters such as `&` in the search text from breaking the URL.","When `q` changes, React runs the cleanup first. `c.abort()` cancels the old request, so a slow old answer can't replace a newer one.","Aborting makes `fetch` reject with an `AbortError`. We ignore that one, since it isn't a real failure."],
examples:[
{title:"A debounced value",code:R`function useDebouncedValue(value, ms) {
  const [slow, setSlow] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSlow(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return slow;
}
// const q = useDebouncedValue(text, 300);
// useEffect(() => { search(q) }, [q]);`,
explain:["Every key press changes `value`, so the effect runs again and starts a new timer.","The cleanup clears the previous timer. Only the last one, after a pause, updates `slow`.","The component shows `text` at once but searches with `q`, so typing stays smooth."]},
{title:"You don't need an effect for this",code:R`// extra render, can get out of step
const [full, setFull] = useState("");
useEffect(() => { setFull(first + " " + last); }, [first, last]);

// better: just calculate it
const full = first + " " + last;

// interval: the updater form avoids old values
useEffect(() => {
  const t = setInterval(() => setCount(c => c + 1), 1000);
  return () => clearInterval(t);
}, []);`,
explain:["The first version renders with the old name, runs the effect, then renders again. The second is always correct and has less code.","In the interval, `setCount(count + 1)` with `[]` would always use the first `count`, so it would stop at 1.","`c => c + 1` receives the newest value, so the effect doesn't need `count` in its list."]}],
trap:"An object or function created during render is new every time. Put it in the dependency array and the effect runs on every render.",
tryit:"Write `useDebouncedValue(value, ms)` using one state and one effect.",
qa:[["Why is there a race condition when fetching in effects?","An older, slower response can arrive after a newer one and overwrite it. Abort or ignore the old request in cleanup."],
["`useEffect` versus `useLayoutEffect`?","`useLayoutEffect` runs before the browser paints. Use it only to measure or adjust layout without flicker."],
["When do you not need an effect?","For derived values and for things caused by a click. Calculate during render, or do the work in the event handler."]]},

"re-renders": {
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
detail:["An update has two parts. In the render phase, React calls your components and builds a description of the UI. In the commit phase, it changes the real DOM where the description differs. Rendering is usually cheap. A slow component or a very large tree is what makes it expensive.","State is tied to a position in the tree. If the same component type stays in the same place, its state is kept. If the type or `key` changes, React removes the old one and starts fresh."],
explain:["In `Bad`, `n` is a fixed value for this render. If it is 0, both lines say \"set it to 1\", so the result is 1.","In `Good`, each function receives the latest pending value. The first turns 0 into 1 and the second turns 1 into 2.","Both versions render once per click, because React batches the two updates together.","Rule: if the next state depends on the current one, use the function form."],
examples:[
{title:"Stop re-renders without memo",code:R`// typing re-renders SlowChart each time
function Page() {
  const [text, setText] = useState("");
  return <>
    <input value={text} onChange={e => setText(e.target.value)} />
    <SlowChart />
  </>;
}

// move the state down: only Search re-renders
function Search() {
  const [text, setText] = useState("");
  return <input value={text} onChange={e => setText(e.target.value)} />;
}
function BetterPage() {
  return <><Search /><SlowChart /></>;
}`,
explain:["In `Page`, each key press changes its state, so `Page` renders again and so do its children, including the chart.","In `BetterPage`, the state lives inside `Search`. The parent doesn't render, so `SlowChart` isn't touched.","This is usually the best first fix: no memo and less code to maintain."]},
{title:"Reset a form with key",code:R`function Profile({ userId }) {
  return <EditForm key={userId} userId={userId} />;
}
function EditForm({ userId }) {
  const [name, setName] = useState("");
  return <input value={name} onChange={e => setName(e.target.value)} />;
}`,
explain:["Without the key, switching from user 1 to user 2 keeps the same `EditForm`, so text typed for user 1 is still there.","A different `key` tells React that this is a different component. The old one is removed and the new one starts empty.","This is cleaner than an effect that clears each field when `userId` changes."]}],
trap:"Using the array index as `key` breaks lists that reorder, insert or delete: input text and state can stick to the wrong row. Use a stable id.",
tryit:"Explain how changing a component's `key` can reset a form.",
qa:[["Does a re-render always update the DOM?","No. React calls the function, compares results, and touches only what changed."],
["How do you find slow renders?","React DevTools Profiler: record an action, see what rendered, how long it took and why."],
["First fix before adding memo?","Move state closer to where it is used, or pass slow parts as `children`, so fewer components render."]]},

"memoization": {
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
detail:["JavaScript compares objects and functions by reference. `{a: 1} === {a: 1}` is false. Every render creates new objects and functions, so to a memoized child they always look changed, even when their content is the same.","The three tools work as a team. `React.memo` on the child does nothing if the parent passes a new function each time. `useCallback` in the parent does nothing if the child isn't memoized. Measure first, then add both together."],
explain:["`Row` is wrapped in `React.memo`, so it renders again only if `item` or `onPick` changes.","`useMemo` filters the list again only when `items` or `q` changes, not when `picked` changes.","`useCallback` with `[]` keeps the same `onPick` for the life of the component. `setPicked` never changes, so the empty list is safe.","Clicking a row changes `picked`, so `List` renders, but no `Row` does."],
examples:[
{title:"What breaks memo, and the fix",code:R`const Card = React.memo(({ style, onOpen, user }) => { /* ... */ });

// new object and new function on every render
<Card style={{ padding: 8 }} onOpen={() => open(user.id)} user={user} />

// stable
const cardStyle = { padding: 8 };        // outside the component
const onOpen = useCallback(() => open(user.id), [user.id]);
<Card style={cardStyle} onOpen={onOpen} user={user} />`,
explain:["In the first version, `style` and `onOpen` are new each time, so memo compares, sees a difference and renders anyway. You pay for the check and gain nothing.","A constant object can live outside the component, so there is only one of it.","`onOpen` changes only when `user.id` changes, which is exactly when it should."]},
{title:"Keep typing smooth with useDeferredValue",code:R`function Search({ items }) {
  const [text, setText] = useState("");
  const slowText = useDeferredValue(text);
  const shown = useMemo(
    () => items.filter(i => i.name.includes(slowText)),
    [items, slowText]);
  return <>
    <input value={text} onChange={e => setText(e.target.value)} />
    <BigList items={shown} />
  </>;
}
// BigList is wrapped in React.memo`,
explain:["The input uses `text`, so it updates immediately.","`slowText` follows a little later. React renders the list with it in the background and drops that work if the user types again.","`useMemo` keeps the same `shown` array while `slowText` is unchanged, so the memoized `BigList` can skip the urgent render."]}],
trap:"`<Row style={{color:\"red\"}} />` defeats memo, because the style object is new on every render.",
tryit:"Your table has 10,000 rows and is slow. List three fixes in the order you'd try them.",
qa:[["Why not memoize everything?","It costs memory and comparison time and makes code harder to read. Measure first."],
["Is `useCallback(fn, deps)` the same as `useMemo(() => fn, deps)`?","Yes, they do the same thing."],
["How do you render 10,000 rows?","Paginate or virtualise, so only visible rows are in the DOM. Memo alone doesn't fix the DOM size."]]},

"state-custom-hooks": {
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
detail:["Sort each piece of data before choosing a tool. Does it come from the server? Use a data library. Should it survive a refresh or be shareable? Put it in the URL. Is it used by one component? Use `useState`. Only what is left may need global state.","A custom hook is a normal function whose name starts with `use` and which calls other hooks. It is a good fit when two components repeat the same state and effect. If there are no hooks inside, a plain function is enough."],
explain:["`useState` receives a function, so localStorage is read only on the first render, not on every one.","`JSON.parse` can throw on damaged data, and storage can be blocked, so both reading and writing are inside `try`.","The effect saves whenever the value or the key changes.","It returns the same `[value, setter]` pair as `useState`, so it is easy to swap in."],
examples:[
{title:"useReducer for linked state",code:R`function reducer(state, action) {
  switch (action.type) {
    case "start": return { status: "loading", data: null, error: null };
    case "done":  return { status: "ready", data: action.data, error: null };
    case "fail":  return { status: "error", data: null, error: action.error };
    default: throw new Error("Unknown action: " + action.type);
  }
}
const [state, dispatch] = useReducer(reducer,
  { status: "idle", data: null, error: null });
// dispatch({ type: "done", data: jobs });`,
explain:["With three separate `useState` calls you could end up loading and showing an error at the same time. Here each action sets a complete, valid state.","The reducer is a plain function: same input, same output. It is easy to test without React.","The `default` case throws, so a spelling mistake in an action name is found at once."]},
{title:"Context without extra renders",code:R`const UserCtx = createContext(null);

function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const value = useMemo(() => ({ user, setUser }), [user]);
  return <UserCtx value={value}>{children}</UserCtx>;
}
function useUser() {
  const ctx = useContext(UserCtx);
  if (!ctx) throw new Error("useUser needs UserProvider above it");
  return ctx;
}`,
explain:["`useMemo` keeps the same object until `user` changes, so components reading the context don't render for nothing.","`useUser` gives a clear error if the provider is missing, instead of \"cannot read property of null\" somewhere else.","React 19 lets you write `<UserCtx value=...>`. In older versions, write `<UserCtx.Provider value=...>`."]}],
trap:"Every component reading a context re-renders when its value changes. `value={{user, setUser}}` is a new object each render, so memoize it or split the context.",
tryit:"The hook above causes trouble with server rendering in Next.js. Say why, then fix it.",
qa:[["Context or Redux?","Context passes values down; it isn't a full state manager. For large, often-changing shared state, a store with selectors re-renders less."],
["When `useReducer`?","When several values change together or the next state depends on the current one in many ways."],
["What are the rules of hooks?","Call them at the top level of a component or hook, never in loops or conditions. React matches hooks by call order."]]},

"next-rendering": {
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
detail:["Ask two questions about each page. Is it the same for everyone? How old may the data be? Same for everyone and rarely changing: static. Same for everyone but changing: ISR. Different per user or always fresh: per request.","In the App Router you rarely pick a mode by name. A page is static by default and becomes dynamic when it reads something from the request, such as `cookies()`, `headers()` or `searchParams`. With Suspense, one page can send its fast parts first and stream the slow parts later."],
explain:["`revalidate = 60` lets Next reuse the finished page for 60 seconds before it makes a new one.","`params` is a promise since Next 15, so we `await` it to get the id from the URL.","The component is `async` and runs on the server, so it can fetch directly. No `useEffect` and no loading state are needed.","If the API fails, throwing shows the nearest `error.js` and avoids saving a broken page."],
examples:[
{title:"Stream the slow part",code:R`import { Suspense } from "react";

export default async function Page({ params }) {
  const { id } = await params;
  const job = await getJob(id);            // fast
  return <>
    <h1>{job.title}</h1>
    <Suspense fallback={<p>Loading similar jobs</p>}>
      <Similar jobId={id} />
    </Suspense>
  </>;
}
async function Similar({ jobId }) {
  const jobs = await getSimilarJobs(jobId); // slow
  return <ul>{jobs.map(j => <li key={j.id}>{j.title}</li>)}</ul>;
}`,
explain:["The title and the fallback text are sent as soon as `getJob` is done.","`Similar` keeps loading on the server. When it is ready, its HTML is sent in the same response and replaces the fallback.","Without Suspense, the visitor would see nothing until the slowest call finished."]},
{title:"Build popular pages ahead of time",code:R`// app/jobs/[id]/page.js
export async function generateStaticParams() {
  const jobs = await getPopularJobs();
  return jobs.map(j => ({ id: String(j.id) }));
}
export async function generateMetadata({ params }) {
  const { id } = await params;
  const job = await getJob(id);
  return { title: job.title, description: job.summary };
}`,
explain:["`generateStaticParams` lists the ids to build during `next build`. Those pages open immediately.","By default, other ids still work. They are made on the first visit.","`generateMetadata` sets the title and description on the server, so search engines and link previews can read them."]}],
trap:"Hydration errors happen when server HTML and the first browser render differ. Usual causes: `Date.now()`, `Math.random()` or reading `window` during render.",
tryit:"Choose a rendering mode for: landing page, public job page, recruiter dashboard, live interview screen. Give one reason each.",
qa:[["What is hydration?","React attaches event handlers to HTML that the server already sent, making it interactive."],
["With ISR, what does a visitor see just after the time expires?","Usually the old page once, while a new one is built in the background. Later visitors get the new page."],
["Is SSR always faster than CSR?","No. Content often appears sooner, but a slow data call delays the first byte. Streaming with Suspense helps."]]},

"server-components": {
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
detail:["Server components run only on the server and send their finished result, not their code. A page with a large date library and a markdown parser can add nothing to the browser bundle if both are used only on the server.","Client components are still needed for anything that reacts to the user. A good shape is a tree with server components for the trunk and small client components as leaves. Data goes from server to client as props, so it has to be something that can be sent over the network."],
explain:["`page.js` has no directive, so it is a server component. It can be `async` and read the database directly.","It passes only `post.id` to the button. Pass what is needed and no more, because props are visible in the browser.","`LikeButton` has `\"use client\"` because it uses state and a click handler.","Only the button's code is sent to the browser. The article is plain HTML."],
examples:[
{title:"A server component inside a client one",code:R`// Tabs.js
"use client";
import { useState } from "react";
export default function Tabs({ children }) {
  const [open, setOpen] = useState(true);
  return <section>
    <button onClick={() => setOpen(!open)}>Toggle</button>
    {open && children}
  </section>;
}

// page.js (server)
export default function Page() {
  return <Tabs><JobList /></Tabs>;   // JobList reads the database
}`,
explain:["If `Tabs` imported `JobList`, it would become client code and the database call would fail.","Here `page.js`, a server component, creates `<JobList />` and passes the finished result as `children`.","`Tabs` only decides whether to show it. It never needs to know what is inside."]},
{title:"A form with a Server Action",code:R`// actions.js
"use server";
export async function addJob(prev, formData) {
  const user = await getUser();
  if (!user) return { error: "Please log in" };
  const title = String(formData.get("title") || "").trim();
  if (!title) return { error: "Title is required" };
  await db.job.create({ data: { title, ownerId: user.id } });
  return { ok: true };
}

// JobForm.js
"use client";
import { useActionState } from "react";
import { addJob } from "./actions";
export default function JobForm() {
  const [state, action, pending] = useActionState(addJob, {});
  return <form action={action}>
    <input name="title" />
    <button disabled={pending}>Save</button>
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}`,
explain:["The form calls a server function directly. You don't write an API route or a `fetch`.","Anyone can call this function with any data, so it checks the login and the title itself. Never trust the form alone.","`useActionState` gives the last returned value and a `pending` flag, used here for the error message and the disabled button."]}],
trap:"Putting `\"use client\"` at the top of the page makes everything it imports client code. Push it down to the small interactive part.",
tryit:"Can a client component show a server component inside it? Work out how using `children`.",
qa:[["Are server components the same as SSR?","No. SSR makes HTML for the first load, and client components still hydrate. Server components never ship their code to the browser."],
["What is a Server Action?","A server function that a form or client code can call. Treat it as a public endpoint: check auth and validate input."],
["How do you keep secrets out of the browser?","Use them only in server code and never prefix them with `NEXT_PUBLIC_`."]]},

"next-caching": {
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
detail:["There are several layers, and it helps to name them: repeated calls removed within one render, stored data, stored pages on the server, and visited pages kept in the browser. When something looks out of date, first find out which layer holds the old copy.","For speed, measure real users before changing anything. LCP is usually about a slow server, a big image or blocking scripts. INP is about long JavaScript tasks. CLS is about things that appear without reserved space."],
explain:["Part 1: `revalidate: 300` stores this response and reuses it for up to 5 minutes.","Part 2: after saving, `revalidatePath(\"/jobs\")` marks that page as out of date, so the next visit shows the new job.","Part 3: `dynamic` puts the chart in its own file, loaded only when it is shown. Until then the visitor sees the loading text.","These are three separate snippets for three different files. `\"use server\"` must be at the top of its own file."],
examples:[
{title:"Refresh by tag",code:R`// reading: label the data
const res = await fetch(API + "/jobs", {
  next: { tags: ["jobs"], revalidate: 3600 },
});

// saving: in a Server Action (Next 16)
"use server";
import { updateTag } from "next/cache";
export async function addJob(formData) {
  await saveJob(formData);
  updateTag("jobs");
}`,
explain:["A tag is a label. Many pages may use the same data, and one call refreshes them all, so you don't need a list of paths.","`updateTag` is for Server Actions, when the user should see their own change straight away.","`revalidateTag(\"jobs\", \"max\")` serves the old copy while a new one is made. In Next 14 and 15 it took only the tag."]},
{title:"Fix LCP and CLS with next/image",code:R`import Image from "next/image";

<Image src="/hero.jpg" alt="Team at work"
  width={1200} height={600} preload
  sizes="(max-width: 800px) 100vw, 1200px" />

<Image src={job.logo} alt="" width={48} height={48} />`,
explain:["`width` and `height` let the browser keep the space free, so nothing jumps when the image arrives. That fixes CLS.","`preload` (called `priority` before Next 16) loads the main image early. Use it only for the one large image at the top.","`sizes` tells the browser how wide the image will be, so a phone downloads a small file.","The logo has neither, so it loads lazily when it is near the screen."]}],
trap:"Caching a page that shows personal data can leak it between users. Anything that depends on cookies must be per request.",
tryit:"A page has a slow LCP. List what you would check, in order.",
qa:[["How do you make a big bundle smaller?","Run the bundle analyser, load heavy parts with dynamic import, replace large libraries, and move `\"use client\"` lower."],
["What usually causes CLS?","Images or ads without a set size, late-loading fonts, and content inserted above what the user is reading."],
["Why does `next/image` help?","It serves the right size and modern formats, lazy loads by default and reserves space to avoid layout shift."]]},

"refs-forms": {
idea:"State is for things the user should see. A ref holds a value that survives renders without causing one, or gives you direct access to a DOM element.",
detail:["A controlled input gets its value from state, so React always knows the text. That makes live checks and formatting easy. An uncontrolled input keeps its own text and you read it on submit, which means less code and fewer renders.","Changing `ref.current` doesn't re-render, so never use it for something on screen. Good uses are focus, scrolling, timer ids, and the latest value for a callback."],
points:["Controlled: `value` plus `onChange`. Uncontrolled: `defaultValue` plus `FormData`.","Don't read or write `ref.current` during render. Use events and effects.","In React 19, `ref` is a normal prop. Older versions need `forwardRef`.","Link each `label` to its input, and connect error text with `aria-describedby`."],
code:R`function Signup() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const input = useRef(null);

  function submit(e) {
    e.preventDefault();
    if (!email.includes("@")) {
      setError("Enter a valid email");
      input.current.focus();
      return;
    }
    setError("");
    save(email);
  }
  return <form onSubmit={submit} noValidate>
    <label htmlFor="email">Email</label>
    <input id="email" ref={input} value={email}
      aria-invalid={!!error} aria-describedby="email-error"
      onChange={e => setEmail(e.target.value)} />
    <p id="email-error" role="alert">{error}</p>
    <button>Sign up</button>
  </form>;
}`,
explain:["The input is controlled: it shows `email`, and each key press updates `email`.","`preventDefault` stops the browser from reloading the page on submit.","If the check fails, we show a message and use the ref to move focus back to the field.","`aria-invalid` and `aria-describedby` let screen readers announce the problem with the right input."],
examples:[
{title:"The same form, uncontrolled",code:R`function Signup() {
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    save(data);            // { email: "...", city: "..." }
  }
  return <form onSubmit={submit}>
    <input name="email" type="email" required />
    <input name="city" defaultValue="Pune" />
    <button>Sign up</button>
  </form>;
}`,
explain:["The browser holds the text, so typing causes no re-renders.","`FormData` collects every input that has a `name`. Adding a field needs no new state.","`required` and `type=\"email\"` give simple checks for free. The server must still check everything."]},
{title:"Remember the previous value",code:R`function Price({ value }) {
  const [prev, setPrev] = useState(value);
  const [trend, setTrend] = useState("same");
  if (value !== prev) {
    setTrend(value > prev ? "up" : "down");
    setPrev(value);
  }
  return <p>{value} ({trend})</p>;
}`,
explain:["The trend is shown on screen, so it belongs in state, not in a ref.","Setting state during render is allowed for the same component if it is inside a condition. React renders again at once, before showing anything.","The condition matters. Without it, this would loop forever."]}],
trap:"`<input value={user.name} />` with `user.name` undefined at first, then a string, gives the \"uncontrolled to controlled\" warning. Use `value={user.name ?? \"\"}`.",
tryit:"Build a 4 box OTP input that moves focus to the next box as you type, and back on Backspace.",
qa:[["Controlled or uncontrolled?","Controlled when the UI must react while typing. Uncontrolled for simple forms that only need the values on submit."],["Why use React Hook Form?","It keeps inputs mostly uncontrolled, so large forms render less, and it handles checks and errors for you."],["Ref versus state?","Both survive renders. Changing state re-renders, changing a ref doesn't."]]},

"error-suspense": {
idea:"An error boundary shows a fallback when a child crashes. Suspense shows a fallback while a child is still loading. Both keep a problem inside one part of the page.",
detail:["Without a boundary, one error during render removes the whole React tree and leaves a blank page. Place boundaries around parts that can fail on their own: a chart, a comments list, a widget.","Suspense works with things that support it: `lazy` components, server components in Next.js, and the `use` hook. A `fetch` in an effect doesn't trigger it. In the App Router, `loading.js` and `error.js` add these wrappers around a page for you."],
points:["Error boundaries must be classes, or you can use the `react-error-boundary` package.","They don't catch errors in event handlers, in ordinary async code or in the boundary itself.","Put Suspense around the slow part, not around the whole page.","`error.js` in Next.js must be a client component."],
code:R`class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { report(error, info.componentStack); }
  render() {
    if (this.state.error)
      return <div role="alert">
        <p>This part didn't load.</p>
        <button onClick={() => this.setState({ error: null })}>Try again</button>
      </div>;
    return this.props.children;
  }
}
// <Boundary><Chart /></Boundary>`,
explain:["When a child throws during render, React calls `getDerivedStateFromError` and the boundary renders the fallback.","`componentDidCatch` is the place to send the error to a logging service.","The button clears the error, so the children are rendered again.","If `Chart` crashes, the rest of the page keeps working."],
examples:[
{title:"Lazy loading with both",code:R`const Editor = lazy(() => import("./Editor"));

function Page() {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)}>Edit</button>
    {open && <Boundary>
      <Suspense fallback={<p>Loading editor</p>}>
        <Editor />
      </Suspense>
    </Boundary>}
  </>;
}`,
explain:["`lazy` is called outside the component. Inside, it would create a new component on each render and lose its state.","The editor's code is downloaded on the first click, and Suspense shows the fallback until it arrives.","If the download fails, for example because the network dropped, the boundary catches it.","`lazy` remembers a failed load, so a real retry needs a page reload or a new `lazy` call."]}],
trap:"Expecting a boundary to catch an error from `onClick` or from a `fetch` in an effect. It won't. Use `try/catch`, and put the error in state to show it.",
tryit:"In a dashboard with four widgets, decide where the boundaries and Suspense wrappers go. Explain what the user sees when one widget is slow and another one fails.",
qa:[["Why is there no hook for error boundaries?","React hasn't added one. Most teams write one small class or use `react-error-boundary`."],["Suspense or an `isLoading` flag?","With a flag, each component handles its own loading. With Suspense, the parent decides what to show for a whole group."],["What does `startTransition` do with Suspense?","It keeps the current screen visible while the next one loads, instead of jumping back to the fallback."]]},

"react-data-fetching": {
idea:"Server data is a copy of something you don't own. A query library stores that copy, shares it between components and decides when to refresh it.",
detail:["With `useEffect` you have to write loading, errors, race conditions, retries, caching and refreshing yourself, in each component. The library does this once. Two components that ask for the same key share a single request.","`staleTime` is the setting to understand. Fresh data is used without asking the server. Stale data is shown at once and refreshed in the background when a component mounts, the window gets focus or the network returns. The default is 0, so everything is stale immediately."],
points:["`queryKey` identifies the data. Include everything the request depends on.","`useQuery` reads. `useMutation` changes.","After a change, call `invalidateQueries` to load the affected lists again.","In Next.js, server components often replace this for the first load. The library is most useful for data that changes while the page is open."],
code:R`function Jobs({ city }) {
  const { data, isPending, error } = useQuery({
    queryKey: ["jobs", { city }],
    queryFn: async ({ signal }) => {
      const res = await fetch("/api/jobs?city=" + encodeURIComponent(city), { signal });
      if (!res.ok) throw new Error("Could not load jobs");
      return res.json();
    },
    staleTime: 60_000,
  });
  if (isPending) return <p>Loading</p>;
  if (error) return <p role="alert">{error.message}</p>;
  return <ul>{data.map(j => <li key={j.id}>{j.title}</li>)}</ul>;
}`,
explain:["The key contains `city`, so each city has its own stored result. Changing the city loads new data, and going back shows the old result at once.","`queryFn` must throw on failure, otherwise the library thinks a 500 page is good data.","`signal` lets the library cancel a request that is no longer needed.","`staleTime: 60_000` means no refetch for one minute."],
examples:[
{title:"Optimistic update",code:R`const qc = useQueryClient();
const like = useMutation({
  mutationFn: id => api.like(id),
  onMutate: async id => {
    await qc.cancelQueries({ queryKey: ["posts"] });
    const before = qc.getQueryData(["posts"]);
    qc.setQueryData(["posts"], old =>
      old?.map(p => (p.id === id ? { ...p, liked: true } : p)));
    return { before };
  },
  onError: (err, id, ctx) => qc.setQueryData(["posts"], ctx?.before),
  onSettled: () => qc.invalidateQueries({ queryKey: ["posts"] }),
});
// like.mutate(post.id)`,
explain:["`onMutate` runs before the request. It stops running refetches, so they can't overwrite our change, and saves the current list.","The heart turns on at once, because we edit the stored copy directly.","If the server refuses, `onError` puts the old list back.","`onSettled` runs either way and loads the true data from the server."]}],
trap:"Copying query data into `useState`. The copy doesn't update when the query refreshes. Use `data` directly and calculate the rest from it.",
tryit:"Explain how you would build infinite scrolling with `useInfiniteQuery`. What does `getNextPageParam` return on the last page?",
qa:[["`staleTime` versus `gcTime`?","`staleTime`: how long data counts as fresh. `gcTime`: how long unused data stays in memory before it is removed."],["Do you still need Redux?","Often not. Once server data moves to a query library, the state that remains is usually small enough for `useState`, context or a small store."],["When is an optimistic update a bad idea?","When failure is likely or serious, such as payments. Show a pending state instead."]]},

"react-testing": {
idea:"Test what the user sees and does, not how the component works inside. Then you can change the code and the tests still make sense.",
detail:["React Testing Library finds elements the way people do: by role, label and text. If `getByRole(\"button\", { name: \"Save\" })` can't find your button, a screen reader user may not find it either.","Balance the kinds of tests. Many fast tests for plain functions, a good number of component tests, and a few end-to-end tests with Playwright for the most important paths, such as login and payment."],
points:["`getBy` throws if missing. `queryBy` returns null, so use it to check that something is absent. `findBy` waits.","`user-event` acts like a real user. `fireEvent` sends only one event.","Replace the network, not your own components. MSW is common for this.","Avoid large snapshots. People accept changes without reading them."],
code:R`import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("shows an error for a bad email", async () => {
  const onSave = vi.fn();
  const user = userEvent.setup();
  render(<Signup onSave={onSave} />);

  await user.type(screen.getByLabelText("Email"), "wrong");
  await user.click(screen.getByRole("button", { name: "Sign up" }));

  expect(await screen.findByText("Enter a valid email")).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
});`,
explain:["The test follows three steps: set up the component, act like a user, then check the result.","`vi.fn()` is a fake function from Vitest that records its calls. In Jest it is `jest.fn()`.","`getByLabelText` works only if the label is linked to the input, so the test checks accessibility too.","`toBeVisible` comes from `@testing-library/jest-dom`, which you load once in the test setup file."],
examples:[
{title:"Test a component that loads data",code:R`const server = setupServer(
  http.get("/api/jobs", () => HttpResponse.json([{ id: 1, title: "React dev" }])));
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

test("lists jobs", async () => {
  render(<Jobs />);
  expect(screen.getByText("Loading")).toBeInTheDocument();
  expect(await screen.findByText("React dev")).toBeInTheDocument();
});

test("shows an error", async () => {
  server.use(http.get("/api/jobs", () => new HttpResponse(null, { status: 500 })));
  render(<Jobs />);
  expect(await screen.findByRole("alert")).toBeInTheDocument();
});`,
explain:["MSW answers requests with fake data. The component uses its real `fetch` code, so that is tested too.","`findByText` waits until the text appears, so you don't need manual delays.","The second test replaces the answer with a 500 for that test only. `resetHandlers` then restores the normal one."]}],
trap:"Checking state or calling internal functions. Such tests break when you tidy the code, and still pass when the page is broken.",
tryit:"List the five tests you would write first for the autocomplete component from the Build section.",
qa:[["Unit, integration and end-to-end?","Unit: one function. Integration: several parts together, such as a form with a fake API. End-to-end: the real app in a real browser."],["How do you test a custom hook?","Usually through a component that uses it. For a shared hook, use `renderHook` and wrap updates in `act`."],["What makes a test flaky?","Fixed waiting times, shared data between tests, real network calls and dates. Wait for a visible result instead."]]},
};
