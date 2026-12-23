// Build and design lessons, by id. Titles and times are in ../content.js. Fields are explained in ./index.js.
const R = String.raw;
export default {
"build-autocomplete": {
idea:"A classic machine coding round. Set a timer for 75 minutes and use plain React.",
points:["Text input with results from any API or a fake async function.","Debounce typing by 300 ms and ignore outdated responses.","Show loading, empty and error states.","Up, Down, Enter and Escape keys work. Clicking outside closes the list."],
detail:["Plan for 5 minutes before you type. List the state you need: the text, the results, the status (idle, loading, error, ready), whether the list is open and which item is highlighted. Everything else can be calculated.","Suggested timing: 15 minutes for a plain input with results, 15 for debounce and race conditions, 15 for the keyboard, 10 for the states and the rest for testing. A simple version that works is worth more than a clever one that doesn't. Try it yourself before you read the code below."],
examples:[
{title:"Key piece: search with debounce and cancel",code:R`function useSearch(text) {
  const [state, setState] = useState({ status: "idle", items: [] });
  useEffect(() => {
    const q = text.trim();
    if (!q) { setState({ status: "idle", items: [] }); return; }
    const c = new AbortController();
    const t = setTimeout(async () => {
      setState(s => ({ ...s, status: "loading" }));
      try {
        const r = await fetch("/api/search?q=" + encodeURIComponent(q),
          { signal: c.signal });
        if (!r.ok) throw new Error();
        setState({ status: "ready", items: await r.json() });
      } catch {
        if (!c.signal.aborted) setState({ status: "error", items: [] });
      }
    }, 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [text]);
  return state;
}`,
explain:["One effect does both jobs. The timer is the debounce, and the cleanup cancels both the timer and a request that is already running.","Old results stay visible while loading, so the list doesn't flicker on each key press.","After an abort we don't touch the state, since a newer search is already on its way.","The component stays simple: it calls `useSearch(text)` and shows one of the four statuses."]},
{title:"Key piece: keyboard control",code:R`function onKeyDown(e) {
  const last = items.length - 1;
  if (e.key === "Escape") return setOpen(false);
  if (!open || last < 0) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    setActive(a => (a >= last ? 0 : a + 1));
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    setActive(a => (a <= 0 ? last : a - 1));
  } else if (e.key === "Enter" && active >= 0) {
    e.preventDefault();
    choose(items[active]);
  }
}`,
explain:["The handler is on the input, so focus never leaves the text box. Only the highlight moves.","`active` starts at -1, which means nothing is highlighted. Set it back to -1 when the results change.","`preventDefault` stops the arrows from moving the text cursor and stops Enter from submitting a form.","At the end of the list it goes back to the start, and the other way round."]}],
trap:"Using `onClick` on an item together with `onBlur` on the input: blur closes the list first, so the click never lands. Use `onMouseDown` with `preventDefault()`.",
tryit:"Bonus: cache earlier searches in a `Map`, and highlight the matching text.",
qa:[["How would you make it accessible?","Use the combobox pattern: `role=\"combobox\"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `role=\"listbox\"` with options."]]},

"build-table": {
idea:"Tests how you organise state. Set a timer for 75 minutes.",
points:["At least 100 rows of data, 10 per page.","Sort by clicking a column: up, down, off.","Search filter that returns to page 1.","Page buttons with correct disabled states."],
detail:["The main lesson is to keep the state small. The data, the search text, the sort and the page are enough. The filtered rows, sorted rows, page count and visible rows are all calculated from those, so they can never disagree.","The order of work matters: filter, then sort, then cut out the page. Say this aloud early. It shows the interviewer that you have thought about the whole flow. Build your own version before you read the code below."],
examples:[
{title:"Key piece: calculate the visible rows",code:R`const [q, setQ] = useState("");
const [sort, setSort] = useState({ key: null, dir: 1 });
const [page, setPage] = useState(1);

const sorted = useMemo(() => {
  const word = q.trim().toLowerCase();
  const found = rows.filter(r => r.name.toLowerCase().includes(word));
  if (!sort.key) return found;
  return found.sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    const n = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
    return n * sort.dir;
  });
}, [rows, q, sort]);

const pages = Math.max(1, Math.ceil(sorted.length / 10));
const current = Math.min(page, pages);
const visible = sorted.slice((current - 1) * 10, current * 10);`,
explain:["`filter` returns a new array, so sorting it afterwards doesn't change the original `rows`.","Numbers are subtracted and text uses `localeCompare`. Comparing numbers as text would put 10 before 9.","`dir` is 1 or -1, so one line handles both directions.","`current` protects against a page that no longer exists, for example when a search leaves only two pages."]},
{title:"Key piece: header click, up, down, off",code:R`function toggleSort(key) {
  setSort(s =>
    s.key !== key ? { key, dir: 1 }
    : s.dir === 1 ? { key, dir: -1 }
    : { key: null, dir: 1 });
  setPage(1);
}

<th aria-sort={sort.key !== "name" ? "none"
  : sort.dir === 1 ? "ascending" : "descending"}>
  <button onClick={() => toggleSort("name")}>Name</button>
</th>`,
explain:["A new column starts with ascending. The second click makes it descending and the third turns sorting off.","Going back to page 1 is expected, because the rows on the current page are now different.","A real `<button>` inside the header works with the keyboard without extra code.","`aria-sort` tells screen readers how the column is sorted."]}],
trap:"Storing filtered rows in state. Store only the search text, sort and page; calculate the visible rows from them.",
tryit:"Bonus: keep page, sort and search in the URL, so refresh and sharing work.",
qa:[["When should paging move to the server?","When the data is too big to send at once or changes often. Then sorting and filtering must be done on the server too."]]},

"build-comments": {
idea:"Tests recursion and updating nested data without mutation. Set a timer for 75 minutes.",
points:["Show comments with replies at any depth.","Add, edit and delete a comment.","Collapse and expand a thread.","Never mutate state."],
detail:["There are two ways to hold the data. A nested tree is easy to show but hard to update, because you must copy each level down to the change. A flat object with ids is easy to update and still easy to show. Name both, then choose the flat one and say why.","Build it in this order: show a fixed tree, add a reply, edit, delete, collapse. Decide early what deleting a comment with replies does. Many sites keep the replies and show \"deleted\" in its place. Try it yourself before you read the code below."],
examples:[
{title:"Key piece: flat data and updates",code:R`const start = {
  root: { id: "root", kids: ["1"] },
  1: { id: "1", text: "First", kids: ["2"] },
  2: { id: "2", text: "A reply", kids: [] },
};
function addReply(all, parentId, id, text) {
  const parent = all[parentId];
  return {
    ...all,
    [id]: { id, text, kids: [] },
    [parentId]: { ...parent, kids: [...parent.kids, id] },
  };
}
function remove(all, parentId, id) {
  const next = { ...all };
  const drop = x => { next[x].kids.forEach(drop); delete next[x]; };
  drop(id);
  next[parentId] = {
    ...all[parentId], kids: all[parentId].kids.filter(k => k !== id) };
  return next;
}`,
explain:["Each comment is stored once under its id. `kids` holds only the ids of its replies.","Adding a reply changes two entries, whatever the depth. Everything else keeps its reference, so memoized comments don't render again.","`remove` also deletes all replies below the comment, using a small recursive function.","The original object is never changed. We always return a new one, so React sees the update."]},
{title:"Key piece: a component that calls itself",code:R`function Comment({ id, all, onReply }) {
  const [open, setOpen] = useState(true);
  const c = all[id];
  return <li>
    <p>{c.text}</p>
    <button onClick={() => onReply(id)}>Reply</button>
    {c.kids.length > 0 && <>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide" : "Show"} {c.kids.length} replies</button>
      {open && <ul>{c.kids.map(k =>
        <Comment key={k} id={k} all={all} onReply={onReply} />)}</ul>}
    </>}
  </li>;
}`,
explain:["`Comment` renders itself for each reply, so any depth works. It stops when `kids` is empty.","`open` is local state. Each comment remembers its own, and nobody else needs to know.","Hiding a thread removes its replies from the page, so their own open or closed state is reset. Mention this trade-off.","With very deep threads, stop indenting after a few levels on small screens."]}],
trap:"A deeply nested tree is painful to update. Store comments by id with a list of child ids, and updates become simple.",
tryit:"Bonus: design the PostgreSQL table for it and write the query that loads one full thread.",
qa:[["How would you store this in PostgreSQL?","A `comments` table with a `parent_id` that points to the same table. Load a thread with a recursive CTE."]]},

"design-notifications": {
idea:"You have real experience here, so make this your strongest design answer. Speak it aloud for 35 minutes, then review.",
points:["Ask first: which channels, how many per day, how fast, what if one fails?","Flow: API, Kafka, a worker per channel, provider, status saved in PostgreSQL.","Cover: retries, dead letter topic, duplicates, user opt-out, provider rate limits.","Separate urgent messages (OTP) from bulk ones, so bulk can't delay them."],
detail:["Use the same structure for every design question: requirements, rough numbers, API, data, main flow, then failures and scaling. Tell the interviewer which part you are in. It keeps you on time and makes you easy to follow.","Do a quick estimate. 10 million messages a day is about 115 per second on average, and maybe 1,000 per second at the busiest time. If the provider allows 200 per second, a queue isn't a nice extra. It is required."],
examples:[
{title:"The main flow and tables",code:R`POST /notifications   { userId, type, data }  + Idempotency-Key
        |
   API: check input, save row (pending), write to outbox
        |
     Kafka: notify.urgent   notify.bulk
        |                        |
   router: user settings, template, quiet hours
        |
   email worker    whatsapp worker    push worker
        |
   provider  ->  webhook: delivered / failed  ->  update status

notifications (id, user_id, type, channel, status, tries, provider_id, created_at)
preferences   (user_id, type, channel, enabled)
templates     (type, channel, language, body)`,
explain:["The API only saves and queues, so it answers quickly even when a provider is slow.","Urgent and bulk messages have separate topics. A campaign with a million messages can't delay an OTP.","Each channel has its own workers, so a WhatsApp outage doesn't stop emails.","The provider tells us the final result later through a webhook. `provider_id` links that message to our row."]},
{title:"Retry delays with jitter",code:R`function nextDelay(tries) {
  const base = Math.min(1000 * 2 ** tries, 15 * 60_000);
  return base / 2 + Math.random() * (base / 2);
}
// tries 0: 0.5 to 1 s     tries 3: 4 to 8 s     tries 10: 7.5 to 15 min

const canRetry = status =>
  status === 429 || status >= 500 || status === undefined;`,
explain:["The delay doubles each time, up to 15 minutes, so a struggling provider gets time to recover.","The random part (jitter) spreads the retries. Otherwise thousands of messages would all come back at the same second.","Only temporary problems are retried: too many requests, server errors and no answer at all.","A 400, such as a wrong phone number, will never work. Mark it as failed right away."]}],
trap:"Drawing boxes before asking about scale and requirements. Spend the first 5 minutes on questions.",
tryit:"Then do two smaller ones in 15 minutes each: URL shortener and rate limiter.",
qa:[["A provider is down for 10 minutes. What happens?","Messages wait in Kafka, workers retry with growing delays, a circuit breaker stops useless calls, and you can switch to a second provider."],
["How do you send 1 million messages fairly?","Split into batches, use many partitions, limit the rate per provider and per customer, and keep urgent traffic on its own topic."]]},

"build-infinite-scroll": {
idea:"Tests data loading, performance and edge cases. Set a timer for 60 minutes.",
detail:["Start with a \"Load more\" button. Once that works, replace the click with an `IntersectionObserver`. This way you have something that works early, and the button stays useful as a fallback after an error.","Think about long sessions too. After 50 pages there are thousands of elements in the DOM and the page gets slow. Say that you would virtualise the list, even if there is no time to build it."],
points:["Load the first page, then more when the user nears the end.","Never load the same page twice, and stop at the last page.","Show loading, error with retry, and \"no more items\".","Going back from a detail page keeps the scroll position."],
examples:[
{title:"Key piece: load pages safely",code:R`function useFeed() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("idle");
  const cursor = useRef(""), busy = useRef(false);

  const loadMore = useCallback(async () => {
    if (busy.current || cursor.current === null) return;
    busy.current = true;
    setStatus("loading");
    try {
      const r = await fetch("/api/feed?cursor=" + cursor.current);
      if (!r.ok) throw new Error();
      const d = await r.json();
      cursor.current = d.nextCursor;
      setItems(old => [...old, ...d.items]);
      setStatus(d.nextCursor === null ? "end" : "idle");
    } catch { setStatus("error"); }
    finally { busy.current = false; }
  }, []);
  return { items, status, loadMore };
}`,
explain:["`busy` is a ref because it changes at once. State would update only on the next render, and two quick calls could both get through.","The cursor comes from the server and points to the next page. `null` means there are no more.","After an error the cursor hasn't moved, so calling `loadMore` again retries the same page.","A cursor is safer than page numbers. If a new post arrives at the top, page 2 would repeat an item."]},
{title:"Key piece: watch the end of the list",code:R`function Feed() {
  const { items, status, loadMore } = useFeed();
  const end = useRef(null);
  useEffect(() => {
    if (status === "error" || status === "end") return;
    const o = new IntersectionObserver(
      ([e]) => e.isIntersecting && loadMore(), { rootMargin: "400px" });
    o.observe(end.current);
    return () => o.disconnect();
  }, [loadMore, status]);

  return <>
    <ul>{items.map(i => <li key={i.id}>{i.title}</li>)}</ul>
    <div ref={end} />
    {status === "loading" && <p role="status">Loading</p>}
    {status === "error" && <button onClick={loadMore}>Try again</button>}
    {status === "end" && <p>No more items</p>}
  </>;
}`,
explain:["The empty `div` is after the list. When it comes within 400 px of the screen, the next page loads.","`status` is a dependency, so the observer is created again after each load. If the page is so short that the `div` is still visible, it loads once more.","After an error the effect stops watching. Otherwise it would retry again and again without a pause.","This also loads the first page, because the list starts empty and the `div` is visible."]}],
trap:"Using a scroll listener without a guard. It fires many times per second and loads the same page several times.",
tryit:"Bonus: show a \"3 new posts\" button at the top without moving what the user is reading.",
qa:[["When is infinite scroll a bad choice?","When people look for something specific, need the footer, or want to return to a place. Use pages or a \"Load more\" button there."],["How does virtualisation work?","Only the rows on screen, plus a few around them, are in the DOM. Empty space above and below keeps the scrollbar correct."]]},

"design-url-shortener": {
idea:"A small, very common design question. It checks whether you can estimate, choose keys and handle many reads.",
detail:["Begin with numbers. 10 million new links a month is only about 4 per second. If each is opened 100 times, that is about 400 reads per second, with higher peaks. So reads matter much more than writes, and caching will do most of the work.","Seven characters from a-z, A-Z and 0-9 give 62 to the power of 7, about 3.5 trillion codes. That is enough for thousands of years at this speed, so length isn't a problem. Avoiding clashes and guessable codes is the more interesting part."],
points:["Ask: custom names, expiry, click statistics, who can create links?","API: `POST /links` gives a code. `GET /:code` redirects.","301 is remembered by browsers, so later clicks may not reach you. 302 lets you count each click.","Count clicks in the background, never during the redirect."],
code:R`const ABC = "0123456789abcdefghijklmnopqrstuvwxyz" +
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function newCode(length = 7) {
  let s = "";
  for (let i = 0; i < length; i++) s += ABC[crypto.randomInt(62)];
  return s;
}
async function createLink(url) {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await pool.query(
      "INSERT INTO links (code, url) VALUES ($1, $2) " +
      "ON CONFLICT DO NOTHING RETURNING code", [code, url]);
    if (r.rowCount) return code;
  }
  throw new Error("No free code found");
}`,
explain:["`crypto.randomInt` gives codes that are hard to guess. Counting up (1, 2, 3) would let anyone read all links.","`code` is the primary key, so the database makes sure there are no duplicates.","If a code is taken, no row comes back and we try another. With trillions of codes this is very rare.","The other common answer is a counter converted to base 62: never a clash, but guessable unless you scramble it."],
examples:[
{title:"The redirect: cache first",code:R`app.get("/:code", async (req, res) => {
  const { code } = req.params;
  if (!/^[0-9a-zA-Z]{7}$/.test(code)) return res.sendStatus(404);

  let url = await redis.get("link:" + code);
  if (url === null) {
    const { rows } = await pool.query(
      "SELECT url FROM links WHERE code = $1", [code]);
    url = rows[0]?.url || "";
    await redis.set("link:" + code, url, "EX", url ? 86400 : 60);
  }
  if (!url) return res.sendStatus(404);

  clicks.add({ code, at: Date.now() });   // queue, no await
  res.redirect(302, url);
});`,
explain:["Links almost never change, so they suit caching well. Most requests never reach PostgreSQL.","Unknown codes are stored too, as an empty string for 60 seconds. Otherwise someone could send random codes and overload the database.","The click goes to a queue and the user doesn't wait for it. A worker saves clicks in batches.","If you allow links to be edited or removed, delete the Redis key at the same time."]}],
trap:"Accepting any URL. Allow only `http:` and `https:`, or someone can store `javascript:` links. Also check against known bad sites, because shorteners are often used for phishing.",
tryit:"Now add expiry dates and custom names. What changes in the table, the cache and the API?",
qa:[["How do you grow beyond one database?","Add read replicas first. Later split by a hash of the code, since every read has the code. There are no joins to break."],["Should the same long URL give the same code?","Usually not, because each person wants their own statistics. If you do want it, add an index on a hash of the URL."],["What if Redis is down?","Read from PostgreSQL. The primary key lookup is fast, and a small in-memory cache in each server takes the most popular links."]]},

"design-chat": {
idea:"Checks real-time delivery, message order and offline users. Speak it aloud for 40 minutes, then compare.",
detail:["Agree on the size first: one-to-one or groups, how large the groups are, whether history is kept, whether read receipts and files are needed. A group of 10 and a channel of 100,000 need different designs.","The key idea is that the database is the truth and the socket is only a fast way to deliver. If a socket message is lost, the client can always ask \"give me everything after message 512\". This one rule solves most of the difficult cases."],
points:["Sending: socket or HTTP. Receiving: WebSocket. Offline: push notification.","Number the messages in each conversation, so order and gaps are clear.","The client gives each message its own id, so a retry doesn't create a copy.","Files go straight to object storage with a signed URL. The message holds only the link."],
code:R`CREATE TABLE messages (
  conversation_id bigint NOT NULL,
  seq bigint NOT NULL,
  client_id uuid NOT NULL,
  sender_id bigint NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, seq),
  UNIQUE (conversation_id, sender_id, client_id)
);
CREATE TABLE members (
  conversation_id bigint NOT NULL,
  user_id bigint NOT NULL,
  last_read_seq bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (conversation_id, user_id)
);
-- after reconnecting
SELECT * FROM messages
WHERE conversation_id = 9 AND seq > 512
ORDER BY seq LIMIT 200;`,
explain:["`seq` counts 1, 2, 3 inside each conversation. If the client has 511 and receives 513, it knows that one is missing.","The primary key keeps the messages of one conversation easy to read in order, so both history and catching up are fast.","The unique rule on `client_id` rejects a message that was sent twice after a bad connection.","`last_read_seq` is one number per person. Unread count is the latest `seq` minus this number, so no row per message is needed."],
examples:[
{title:"Save, number and deliver",code:R`async function sendMessage(user, convId, clientId, body) {
  const msg = await inTransaction(async c => {
    await checkMember(c, convId, user.id);
    const conv = await c.query(
      "UPDATE conversations SET last_seq = last_seq + 1 " +
      "WHERE id = $1 RETURNING last_seq", [convId]);
    const m = await c.query(
      "INSERT INTO messages (conversation_id, seq, client_id, sender_id, body) " +
      "VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [convId, conv.rows[0].last_seq, clientId, user.id, body]);
    return m.rows[0];
  });
  await redis.publish("conv:" + convId, JSON.stringify(msg));
  await pushQueue.add({ convId, seq: msg.seq });
  return msg;
}`,
explain:["The `UPDATE` locks the conversation row, so two people sending together get different numbers without gaps.","If the insert fails, for example because of a repeated `client_id`, the number is rolled back too. The caller then returns the message saved earlier.","Only after saving do we publish. Every server passes it to its own connected members.","The push worker checks later who is offline and sends them a notification."]}],
trap:"Ordering by the time from the user's phone. Phone clocks are often wrong, so messages would jump around. Use the server's `seq`.",
tryit:"How would you show \"online\" and \"last seen\"? Think about people who lose signal without logging out.",
qa:[["How do you handle a very large group?","Don't send to every member one by one. Store the message once, notify the servers, and let clients load it when they open the chat."],["PostgreSQL or Cassandra for messages?","PostgreSQL is fine for a long time, especially with partitions. Cassandra suits very large write volumes with simple reads by conversation. Say what size would make you switch."],["What do one tick and two ticks mean in the system?","One: the server saved it. Two: the receiver's device confirmed it. Read: their `last_read_seq` reached that message."]]},
};
