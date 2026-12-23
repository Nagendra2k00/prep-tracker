// Node and Express lessons, by id. Titles and times are in ../content.js. Fields are explained in ./index.js.
const R = String.raw;
export default {
"node-event-loop": {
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
detail:["Imagine a waiter who takes your order, gives it to the kitchen and serves other tables while the food is cooked. That is Node: one waiter (your JavaScript) and a kitchen (the operating system and a small thread pool). It works well until the waiter starts cooking.","So Node suits work that mostly waits: APIs, chat, proxies, streaming. For heavy calculation such as resizing images or making PDFs, move the work to a worker thread, a separate service or a queue."],
explain:["Everything is inside a file read callback, so we begin in the poll phase.","When the callback ends, `nextTick` runs first, then promise callbacks. Both come before the loop moves on.","The next phase after poll is check, where `setImmediate` runs.","The timer has to wait until the loop goes round to the timers phase. Outside an I/O callback, the order of timeout and immediate isn't guaranteed."],
examples:[
{title:"Move CPU work to a worker",code:R`// server.js
const { Worker } = require("node:worker_threads");
const runJob = n => new Promise((resolve, reject) => {
  const w = new Worker("./sum.js", { workerData: n });
  w.once("message", resolve);
  w.once("error", reject);
  w.once("exit", code => {
    if (code !== 0) reject(new Error("Worker stopped: " + code));
  });
});
app.get("/sum", async (req, res) => res.json({ sum: await runJob(1e9) }));

// sum.js
const { parentPort, workerData } = require("node:worker_threads");
let s = 0;
for (let i = 0; i < workerData; i++) s += i;
parentPort.postMessage(s);`,
explain:["The loop runs in another thread, so the main thread keeps answering other requests.","`workerData` sends the input. `postMessage` sends the answer back. Data is copied between threads.","The promise wrapper lets the route simply `await` the result.","Starting a worker takes time. With many jobs, use a pool such as `piscina` and don't start one per request."]},
{title:"Stream a big file",code:R`const { pipeline } = require("node:stream/promises");
const { createReadStream } = require("node:fs");
const { createGzip } = require("node:zlib");

app.get("/export", async (req, res) => {
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Encoding", "gzip");
  try {
    await pipeline(createReadStream("big.csv"), createGzip(), res);
  } catch (e) {
    console.error("export failed", e.message);
    res.destroy();
  }
});`,
explain:["`readFile` would load the whole file into memory for each user. The stream uses small pieces, so memory stays low.","The data goes from disk, through compression, to the browser. Each step slows down if the next one is busy.","`pipeline` closes everything when one part fails, for example when the user cancels the download.","Once data has been sent we can't change the status code, so on error we just close the connection."]}],
trap:"A large `JSON.parse`, a `readFileSync` or a bad regex inside a request handler freezes every user, not just one.",
tryit:"Explain in 60 seconds: how can one thread serve thousands of users?",
qa:[["Cluster versus worker threads?","Cluster: separate processes, each with its own memory, to handle more requests. Workers: threads in one process, for CPU-heavy jobs."],
["Why use streams?","They process data piece by piece, so a 2 GB file doesn't sit in memory. `pipeline()` also handles errors and backpressure."],
["What is backpressure?","The reader is faster than the writer. Streams pause reading until the writer catches up."]]},

"express-middleware": {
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
detail:["Every middleware has three choices: change `req` or `res` and call `next()`, send a response and stop, or call `next(err)` to jump to the error handler. If it does none of these, the request hangs until it times out.","Keep routes thin. The controller reads the request and sends the response. The service holds the business rules and knows nothing about Express, so you can test it alone or use it from a Kafka consumer."],
explain:["`wrap` runs the handler and sends any rejected promise to `next`, so the error handler gets it. Express 5 does this for you.","`express.json` reads the body into `req.body`. The limit rejects very large bodies.","`return res.status(404)` ends the function there, so the last line doesn't try to send a second response.","The error handler logs the details for you and sends only a general message to the user."],
examples:[
{title:"Request log with timing",code:R`app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(req.method, req.originalUrl, res.statusCode, ms.toFixed(1) + "ms");
  });
  next();
});`,
explain:["It is placed first, so it measures everything that comes after it.","We can't log the status yet, because the route hasn't run. The `finish` event fires when the response has been sent.","`start` is remembered through a closure, so every request has its own.","`hrtime` isn't affected if the computer's clock changes. `Date.now()` is."]},
{title:"Validate, then use a service",code:R`const { z } = require("zod");
const JobInput = z.object({
  title: z.string().trim().min(3).max(120),
  salary: z.number().int().positive().optional(),
});
const validate = schema => (req, res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return res.status(400).json({ errors: r.error.issues });
  req.body = r.data;
  next();
};
app.post("/jobs", auth, validate(JobInput), async (req, res) => {
  const job = await jobService.create(req.user.id, req.body);
  res.status(201).json(job);
});`,
explain:["`validate` is a function that returns middleware, so you can reuse it with any schema.","If the data is wrong, the request ends with a 400 and the route never runs.","`r.data` holds only the fields in the schema. Extra fields such as `isAdmin: true` are removed.","The route now reads like a sentence: check login, check input, create, reply with 201."]},
{title:"Graceful shutdown",code:R`const server = app.listen(3000);

process.on("SIGTERM", () => {
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});`,
explain:["Docker and Kubernetes send `SIGTERM` before they stop your app, for example during a deployment.","`server.close` refuses new connections and calls back when the current ones are finished.","Then we close the database pool and exit with 0, which means success.","If something hangs, the timer ends the process after 10 seconds. `unref` stops the timer itself from keeping the app alive."]}],
trap:"Forgetting `return` after sending a response lets the code continue and send again: \"Cannot set headers after they are sent\".",
tryit:"Write middleware that logs method, URL, status and time taken. Hint: `res.on(\"finish\", ...)`.",
qa:[["401 versus 403?","401: we don't know who you are. 403: we know you, but you're not allowed."],
["PUT versus PATCH?","PUT replaces the whole resource and is idempotent. PATCH changes part of it."],
["What is graceful shutdown?","On SIGTERM: stop taking new requests, finish current ones, close DB and Kafka connections, then exit."]]},

"auth-jwt": {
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
detail:["A JWT has three parts joined by dots: header, payload and signature. The first two are only base64, so anyone can read them. The signature proves that nobody changed them, because making it needs your secret key.","The trade-off is simple. With sessions, the server looks up each request, so it can end a login at any moment. With a JWT there is no lookup, but a stolen token works until it expires. That is why access tokens are kept short."],
explain:["The token comes in the `Authorization: Bearer ...` header, and we remove the first word.","`jwt.verify` checks both the signature and the expiry. It throws if either is wrong, so we answer 401.","Naming the allowed algorithms stops attacks where the token tries to choose a weaker one.","`allow(\"admin\")` returns middleware that runs after `auth` and gives 403 for the wrong role."],
examples:[
{title:"Signup and login with bcrypt",code:R`app.post("/signup", async (req, res) => {
  const hash = await bcrypt.hash(req.body.password, 12);
  await User.create({ email: req.body.email, password_hash: hash });
  res.status(201).end();
});
app.post("/login", async (req, res) => {
  const user = await User.findOne({ where: { email: req.body.email } });
  const ok = await bcrypt.compare(req.body.password, user?.password_hash || DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "Wrong email or password" });
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET,
    { subject: String(user.id), expiresIn: "15m" });
  res.json({ token });
});`,
explain:["The 12 is the cost. Each step up doubles the work, for you and for an attacker.","`compare` reads the salt from the stored hash, so you don't store it separately.","We compare even when the user doesn't exist, so the response time doesn't reveal which emails are registered. The error message is the same for both cases too.","The token carries only an id and a role. Never put a password or private data in it."]},
{title:"Refresh token rotation",code:R`app.post("/refresh", async (req, res) => {
  const hash = sha256(req.cookies.refresh || "");
  const [row] = await sql(
    "UPDATE refresh_tokens SET used_at = now() " +
    "WHERE hash = $1 AND used_at IS NULL AND expires_at > now() " +
    "RETURNING user_id", [hash]);
  if (!row) return res.status(401).json({ error: "Please log in" });

  const next = crypto.randomBytes(32).toString("hex");
  await saveRefreshToken(row.user_id, sha256(next));
  res.cookie("refresh", next,
    { httpOnly: true, secure: true, sameSite: "strict", path: "/refresh" });
  res.json({ token: makeAccessToken(row.user_id) });
});`,
explain:["The refresh token is a long random value, and only its hash is stored. A leaked table can't be used to log in.","The `UPDATE` checks and marks the token in one step, so it can be used only once, even if two requests arrive together.","Each refresh gives a new token. If an old one is used again, it may have been stolen, and many systems then log the user out everywhere.","The cookie is sent only to `/refresh`, and JavaScript in the page can't read it."]},
{title:"Check who owns the record",code:R`// unsafe: any logged-in user can read any invoice
app.get("/invoices/:id", auth, async (req, res) => {
  res.json(await Invoice.findByPk(req.params.id));
});

// safe
app.get("/invoices/:id", auth, async (req, res) => {
  const inv = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.user.sub },
  });
  if (!inv) return res.status(404).json({ error: "Not found" });
  res.json(inv);
});`,
explain:["In the first version, changing the number in the URL shows someone else's invoice. This is one of the most common API security bugs.","In the second, the owner is part of the query, so other people's rows are never found.","We answer 404, not 403, so we don't confirm that the invoice exists."]}],
trap:"Checking only that the user is logged in. Also check that this record belongs to them, or anyone can change the id in the URL and see other people's data.",
tryit:"Draw the refresh token flow: login, expired access token, refresh, logout.",
qa:[["Where should the browser keep tokens?","An `httpOnly`, `Secure`, `SameSite` cookie is safer against XSS than localStorage. Cookies need CSRF protection."],
["How do you log out a JWT user?","Keep access tokens short and delete the refresh token. For instant logout, keep a blocklist in Redis until the token expires."],
["Why is bcrypt slow on purpose?","So that guessing billions of passwords from a leaked database is impractical. The salt makes equal passwords hash differently."]]},

"redis-caching": {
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
detail:["Redis keeps its data in memory, so a read usually takes under a millisecond plus network time. It also has useful types: strings, hashes, lists, sets and sorted sets. That makes it good for sessions, rate limits, leaderboards and simple queues too.","Before adding a cache, check that you need one. A missing index is often the real problem. A cache brings its own costs: old data, more moving parts, and bugs that are hard to repeat. Cache what is read often, changes rarely and can be slightly old."],
explain:["`getJob` looks in Redis first. If it is there (a hit), the database isn't touched.","On a miss, it reads PostgreSQL and stores the result. `\"EX\", 300` removes it after 300 seconds.","Redis stores text, so we use `JSON.stringify` to save and `JSON.parse` to read. Dates come back as strings.","`updateJob` changes the database first and then deletes the key, so the next read loads the new value."],
examples:[
{title:"Rate limiter",code:R`async function rateLimit(req, res, next) {
  const minute = Math.floor(Date.now() / 60_000);
  const key = "rate:" + req.user.id + ":" + minute;
  const [[, count]] = await redis.multi()
    .incr(key).expire(key, 120).exec();
  if (count > 100)
    return res.status(429).set("Retry-After", "60")
      .json({ error: "Too many requests" });
  next();
}`,
explain:["The key contains the user and the current minute, so a new count begins each minute.","`INCR` is atomic. Two requests at the same moment still get two different numbers.","`multi` sends both commands together, so a key can't be left without an expiry.","Weak point: 100 requests at the end of one minute and 100 at the start of the next are all allowed. A sliding window or token bucket fixes that."]},
{title:"Stop a cache stampede",code:R`async function getPopular() {
  const hit = await redis.get("popular");
  if (hit) return JSON.parse(hit);

  const gotLock = await redis.set("popular:lock", "1", "EX", 10, "NX");
  if (!gotLock) {
    await new Promise(r => setTimeout(r, 100));
    return getPopular();
  }
  try {
    const data = await slowQuery();
    const ttl = 300 + Math.floor(Math.random() * 60);
    await redis.set("popular", JSON.stringify(data), "EX", ttl);
    return data;
  } finally {
    await redis.del("popular:lock");
  }
}`,
explain:["`NX` means \"set only if it doesn't exist\", so just one request gets the lock and runs the slow query.","The others wait 100 ms and look in the cache again.","The lock expires after 10 seconds, so a crash can't block everyone forever.","The random extra seconds stop many keys from expiring at the same moment. In production, also limit the retries, and store a random value in the lock so you delete only your own."]}],
trap:"Cache stampede: a popular key expires and hundreds of requests hit the database together. Use a short lock, or add random seconds to the TTL.",
tryit:"Design a rate limiter with Redis: 100 requests per minute per user. Which commands and which key?",
qa:[["Why delete the key instead of updating it?","Two updates at once can write the cache in the wrong order. Deleting lets the next read load the true value."],
["What should not be cached?","Data that must be exact right now, such as a balance at payment time, and data that is rarely read again."],
["What is an eviction policy?","What Redis removes when memory is full. For a cache, `allkeys-lru` is common: least recently used goes first."]]},

"kafka-reliability": {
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
detail:["Kafka is a log that you add to, not a queue that empties. Messages stay for a set time, and each consumer group remembers its own position, called the offset. That is why email, analytics and search can all read the same events independently.","A duplicate appears like this: the consumer does the work, then crashes before saving its offset. After restarting, it gets the same message again. You can't fully avoid this when an outside system is involved, so you design the work so that doing it twice is harmless."],
explain:["Every event has its own `eventId`, created by the producer. It stays the same if the message is delivered again.","`findOrCreate` tries to insert that id. The unique column makes sure only one insert can succeed, even with two consumers.","If `created` is false, the message was handled earlier, so we return and the offset moves on.","If `sendEmail` throws, the message is retried, but the log row already exists. That gap is explained under Common mistake."],
examples:[
{title:"Retry topic and dead letter topic",code:R`async function handle(message) {
  const tries = Number(message.headers?.tries?.toString() || 0);
  try {
    await work(JSON.parse(message.value.toString()));
  } catch (e) {
    const topic = tries < 3 ? "email.retry" : "email.dead";
    await producer.send({
      topic,
      messages: [{
        key: message.key, value: message.value,
        headers: { tries: String(tries + 1), error: e.message },
      }],
    });
  }
}`,
explain:["Retrying in place would block every message behind it in the partition. Moving the bad one to another topic keeps the rest going.","A header counts the attempts. After three retries the message goes to the dead letter topic, where a person can look at it.","The consumer of `email.retry` should wait before each attempt, for longer each time.","Retried messages lose their place in the order. If order matters for a key, you need a different plan."]},
{title:"The outbox pattern",code:R`// 1. same transaction: data and event
await sequelize.transaction(async t => {
  const order = await Order.create(data, { transaction: t });
  await Outbox.create({
    topic: "orders", key: String(order.id),
    payload: { eventId: crypto.randomUUID(), orderId: order.id },
  }, { transaction: t });
});

// 2. a separate loop publishes
const rows = await Outbox.findAll(
  { where: { sent_at: null }, order: [["id", "ASC"]], limit: 100 });
for (const r of rows) {
  await producer.send({ topic: r.topic,
    messages: [{ key: r.key, value: JSON.stringify(r.payload) }] });
  await r.update({ sent_at: new Date() });
}`,
explain:["Saving to the database and then sending to Kafka are two steps. A crash between them loses the event.","Here the order and its event are saved together. Either both exist or neither does.","The second part sends what hasn't been sent and marks it. If it crashes after sending but before marking, the event is sent twice.","That is fine, because consumers check `eventId`. The outbox and safe consumers belong together."]}],
trap:"The code above has a gap: a crash after saving the log but before sending means the email is never sent. Fix: store a status (pending, sent), retry pending ones, and pass an idempotency key to the provider if it supports one.",
tryit:"Say in 2 minutes how your bulk email or WhatsApp sender works, and what happens when the provider is down for 10 minutes.",
qa:[["Why Kafka instead of direct API calls?","The sender doesn't wait, spikes are absorbed, several services can read the same event, and messages can be replayed."],
["6 partitions and 8 consumers in a group?","Two consumers sit idle. Partitions set the maximum parallelism in a group."],
["What is consumer lag?","How far behind the consumer is. If it keeps growing, add consumers (up to the partition count) or make processing faster."],
["What is the outbox pattern?","Save the event in the same database transaction as the data. A separate process then publishes it, so neither is lost."]]},

"rest-api-design": {
idea:"A good API is predictable. URLs name things, HTTP methods say what to do, and status codes say what happened.",
detail:["If a developer can guess your next endpoint from the last one, the design is good. Use plural nouns, the same naming style everywhere and one error format for the whole API.","Plan for change from the start. Adding a field is safe. Removing or renaming one breaks old apps, especially mobile apps that people don't update. That is when you need a new version."],
points:["Use `/jobs/42/applications`, not `/getApplicationsForJob?id=42`.","GET, PUT and DELETE are idempotent: repeating them leaves the same result. POST isn't.","201 created, 204 no body, 400 bad input, 404 missing, 409 conflict, 422 failed rules, 429 too many.","Always limit lists. Never return a whole table."],
code:R`// GET /jobs?city=Pune&limit=20&cursor=120
app.get("/jobs", async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const cursor = Number(req.query.cursor) || null;
  const rows = await sql(
    "SELECT id, title, city FROM jobs " +
    "WHERE ($1::text IS NULL OR city = $1) " +
    "AND ($2::bigint IS NULL OR id < $2) " +
    "ORDER BY id DESC LIMIT $3",
    [req.query.city || null, cursor, limit + 1]);
  const items = rows.slice(0, limit);
  res.json({
    items,
    nextCursor: rows.length > limit ? items.at(-1).id : null,
  });
});`,
explain:["`limit` is kept between 1 and 100, so nobody can ask for a million rows.","`$1`, `$2` and `$3` are parameters. User input never becomes part of the SQL text, which prevents SQL injection.","We ask for one row more than needed. If it comes back, there is a next page, and no separate count is needed.","`nextCursor` is the last id shown. The client sends it back to get the next page."],
examples:[
{title:"Idempotency key for payments",code:R`app.post("/payments", auth, async (req, res) => {
  const key = req.get("Idempotency-Key");
  if (!key) return res.status(400).json({ error: "Idempotency-Key is required" });

  const [row, created] = await Payment.findOrCreate({
    where: { user_id: req.user.sub, idem_key: key },  // unique together
    defaults: { amount: req.body.amount, status: "pending" },
  });
  if (created) await paymentQueue.add({ paymentId: row.id });
  res.status(created ? 202 : 200).json({ id: row.id, status: row.status });
});`,
explain:["If the network drops, the app doesn't know whether the payment worked, so it tries again. Without protection the user pays twice.","The client creates one key per payment and sends the same key on each retry.","The first request creates the row. A repeat finds it and returns the same payment.","A unique constraint on both columns is what makes it safe. Checking first in code isn't enough when two requests arrive together."]}],
trap:"Returning status 200 with `{ \"error\": \"...\" }`. Clients, monitoring and caches all think it worked. Use the correct status code.",
tryit:"Design the endpoints for interview booking: list free slots, book, reschedule, cancel. Give the method, URL and status codes for each.",
qa:[["How do you version an API?","`/v1/` in the URL is the most common and easiest to see. A header also works. Raise the version only for breaking changes."],["REST or GraphQL?","REST is simpler and easy to cache. GraphQL helps when many screens need different shapes of the same data, but limits, caching and security take more work."],["What is an N+1 problem in an API?","The client loads a list and then makes one call per item. Offer an `include` option or a combined endpoint."]]},

"api-security": {
idea:"Treat everything from outside as untrusted: body, query, headers, files and even ids. Check it on the server every time.",
detail:["Most real attacks aren't clever. They use a missing owner check, a query built from text, a leaked key, or an old package. Getting the basics right on every endpoint protects you from most of them.","Work in layers, so one mistake isn't fatal. Validate input, use parameters in SQL, give the database user only the rights it needs, limit request rates, and keep a log of important actions."],
points:["SQL injection: use parameters, never join strings.","XSS: escape output. React does it for you, except with `dangerouslySetInnerHTML`.","CSRF: `SameSite` cookies, plus a token or an origin check for sensitive actions.","Secrets: environment variables or a secret manager, never in git. If one leaks, replace it."],
code:R`// unsafe: id = "1 OR 1=1" returns every row
db.query("SELECT * FROM users WHERE id = " + req.params.id);

// safe
db.query("SELECT id, name FROM users WHERE id = $1", [req.params.id]);

// column names can't be parameters, so use an allow list
const SORT = { newest: "created_at DESC", title: "title ASC" };
const order = Object.hasOwn(SORT, req.query.sort)
  ? SORT[req.query.sort] : SORT.newest;
db.query("SELECT id, title FROM jobs ORDER BY " + order + " LIMIT 20");`,
explain:["In the first query, the user's text becomes part of the SQL, so they can change what it does.","In the second, the SQL and the value travel separately. The database treats the value only as data.","It also names the columns, so a password hash is never returned by accident.","`ORDER BY` can't take a parameter. We map known words to fixed text, and anything unknown gets the default."],
examples:[
{title:"Safe defaults for an Express app",code:R`app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: ["https://app.example.com"], credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use("/login", rateLimit({ windowMs: 15 * 60_000, limit: 20 }));

app.patch("/me", auth, async (req, res) => {
  const { name, phone } = req.body;
  await User.update({ name, phone }, { where: { id: req.user.sub } });
  res.status(204).end();
});`,
explain:["`helmet` sets security headers, for example to block loading from unknown places.","`cors` lists which websites may read your API from a browser. It doesn't stop scripts or tools outside a browser, so it isn't a login.","The rate limit on `/login` slows down password guessing.","`/me` picks only `name` and `phone`. Passing the whole `req.body` would let someone send `role: \"admin\"`. This bug is called mass assignment."]},
{title:"Verify a webhook",code:R`app.post("/webhooks/pay", express.raw({ type: "application/json" }),
  (req, res) => {
    const expected = crypto.createHmac("sha256", process.env.HOOK_SECRET)
      .update(req.body).digest();
    const given = Buffer.from(req.get("x-signature") || "", "hex");
    if (given.length !== expected.length ||
        !crypto.timingSafeEqual(given, expected))
      return res.status(401).end();

    queue.add(JSON.parse(req.body));
    res.status(200).end();
  });`,
explain:["Anyone can send a request to this URL, so we must prove that it came from the provider.","Both sides know the secret. We calculate the signature from the body and compare it with the one sent.","`express.raw` is needed because the signature covers the exact bytes. Register this route before `express.json`.","`timingSafeEqual` takes the same time whether the values match or not. The real work goes to a queue, so we can answer quickly."]}],
trap:"Hiding a button in the UI and calling it secure. Anyone can call the endpoint directly. The server must check the permission again.",
tryit:"Take one endpoint you wrote recently and check: login, owner, input, output fields, rate limit, logs. What is missing?",
qa:[["What does CORS protect?","It stops other websites from reading your API's responses in a user's browser. It isn't protection for the API itself."],["What is SSRF?","Your server is tricked into calling an internal address, for example through a user supplied image URL. Allow only known hosts and block private IP ranges."],["An API key was pushed to git. What now?","Replace the key first, because removing the commit doesn't help once it has been copied. Then check the logs for misuse and add secret scanning."]]},

"websockets": {
idea:"HTTP waits for the client to ask. A WebSocket keeps one connection open, so both sides can send at any time.",
detail:["Choose the simplest thing that works. Polling every 30 seconds is fine for slow changes. Server-Sent Events (SSE) suit one-way updates such as notifications or progress. WebSockets are for two-way traffic such as chat, games and shared editing.","The hard part is running more than one server. User A may be connected to server 1 and user B to server 2. When A sends a message, server 1 has to tell the others, usually with Redis pub/sub or a similar channel."],
points:["A WebSocket starts as an HTTP request and is then upgraded.","Check login and origin during that first request.","Send pings to find dead connections.","Clients must reconnect with growing delays, then ask for what they missed."],
code:R`const wss = new WebSocketServer({ server });

wss.on("connection", async (ws, req) => {
  ws.on("error", console.error);
  const user = await userFromCookie(req.headers.cookie);
  if (!user) return ws.close(4401, "Please log in");

  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  ws.on("message", data => handleMessage(user, data));
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30_000);`,
explain:["This uses the `ws` package on the same server as your API.","The login cookie comes with the first request, so we can check the user before accepting messages. Codes from 4000 to 4999 are free for your own use.","A phone that loses signal doesn't say goodbye. Every 30 seconds we send a ping, and a live client answers with a pong.","If no pong came since the last round, the connection is dead and we end it to free memory."],
examples:[
{title:"Share messages between servers",code:R`const pub = new Redis(), sub = new Redis();
const rooms = new Map();        // roomId -> Set of sockets here

sub.psubscribe("room:*");
sub.on("pmessage", (pattern, channel, text) => {
  const sockets = rooms.get(channel.slice(5)) || [];
  for (const ws of sockets)
    if (ws.readyState === WebSocket.OPEN) ws.send(text);
});

async function sendToRoom(roomId, msg) {
  const saved = await Message.create({ roomId, ...msg });
  await pub.publish("room:" + roomId, JSON.stringify(saved));
}`,
explain:["Each server knows only its own sockets. Redis passes every message to all servers.","Two Redis connections are needed, because one that is subscribed can't run normal commands.","The message is saved before it is published. Redis pub/sub doesn't keep anything, so an offline user reads it from the database later.","Each server then sends it to its own sockets in that room."]},
{title:"Server-Sent Events: simpler, one way",code:R`// server
app.get("/events", auth, (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  res.flushHeaders();
  const send = d => res.write("data: " + JSON.stringify(d) + "\n\n");
  const stop = notifications.subscribe(req.user.id, send);
  req.on("close", stop);
});

// browser
const es = new EventSource("/events");
es.onmessage = e => show(JSON.parse(e.data));`,
explain:["The response is never finished. The server keeps writing small pieces to it.","The format is plain text: `data: `, then the content, then an empty line.","The browser reconnects by itself if the connection drops. With WebSockets you write that part.","`EventSource` can't send custom headers, so login has to use a cookie."]}],
trap:"Trusting the client about who sent the message. Take the user from the checked connection, never from the message body.",
tryit:"Design typing indicators for a chat. How often do you send them, and what happens if \"stopped typing\" never arrives?",
qa:[["WebSocket or SSE?","SSE for server to client only: simpler, and reconnects by itself. WebSocket when the client also sends often."],["How do you handle many connections?","Run several servers behind a load balancer, share messages through Redis or a broker, keep per-connection memory small and raise the open file limit."],["How do you avoid lost messages?","Give each message an id. After reconnecting, the client sends the last id it saw and the server returns everything newer."]]},

"node-testing-logging": {
idea:"Tests tell you that code works before release. Logs and metrics tell you what it is doing after release.",
detail:["For an API, the most useful tests call the real endpoint with a real test database. They cover routing, validation, SQL and the response together. Use small unit tests for tricky rules, such as price or date calculations.","Write logs as JSON with fixed fields, so you can search them. Give each request an id and include it in every line. Then one search shows the full story of a request, even across services."],
points:["Each test creates its own data and doesn't depend on test order.","Log levels: error needs action, warn is unusual, info is normal, debug is for development.","Never log passwords, tokens or full card numbers.","Watch four things: traffic, error rate, response time (p95) and how full the resources are."],
code:R`import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../app.js";

test("a user can't read someone else's invoice", async () => {
  const asha = await makeUser();
  const ravi = await makeUser();
  const inv = await makeInvoice(asha);

  const own = await request(app).get("/invoices/" + inv.id)
    .set("Authorization", "Bearer " + tokenFor(asha));
  assert.equal(own.status, 200);

  const other = await request(app).get("/invoices/" + inv.id)
    .set("Authorization", "Bearer " + tokenFor(ravi));
  assert.equal(other.status, 404);
});`,
explain:["Node has a built-in test runner, so you need only `supertest` for the requests.","`supertest` uses `app` directly. For this to work, `app.js` must export the app without calling `listen`.","The helpers create new users each time, so tests can run in any order.","Both sides are checked. Testing only the 404 would also pass if the endpoint were completely broken."],
examples:[
{title:"A request id in every log line",code:R`import { AsyncLocalStorage } from "node:async_hooks";
import pino from "pino";

const store = new AsyncLocalStorage();
export const log = pino({
  mixin: () => store.getStore() || {},
  redact: ["password", "token"],
});

app.use((req, res, next) => {
  const requestId = req.get("x-request-id") || crypto.randomUUID();
  res.set("x-request-id", requestId);
  store.run({ requestId }, next);
});

// anywhere, with no extra argument:
log.info({ jobId: 7 }, "job created");`,
explain:["`AsyncLocalStorage` keeps a value for one request and everything it starts, including code after an `await`.","`mixin` adds that value to each line, so you don't pass the id through every function.","`redact` hides those top-level fields if someone logs them by mistake.","The id is also sent back to the client. A user can report it, and you can find their exact request."]}],
trap:"Mocking the database in every test. The tests pass while the real query has a typo. Use a real PostgreSQL in Docker for API tests.",
tryit:"Memory of your Node service grows until it restarts. Write down your steps to find the leak.",
qa:[["How do you find a memory leak?","Take two heap snapshots some time apart with `node --inspect` and compare them. Usual causes: growing Maps, listeners never removed, and caches without a limit."],["Why look at p95 and not the average?","The average hides slow requests. A p95 of 2 s means 1 in 20 requests takes longer than that."],["Logs, metrics and traces?","Metrics show that something is wrong, traces show where, and logs show why."]]},
};
