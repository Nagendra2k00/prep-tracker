// JavaScript lessons, by id. Titles and times are in ../content.js. Fields are explained in ./index.js.
const R = String.raw;
export default {
"closures": {
idea:"A function remembers the variables from the place where it was created, even after that outer function has finished.",
points:["Each call of the outer function creates a fresh set of variables.","The inner function keeps a live link to the variable, not a copy of its value.","Used for private data, counters, debounce, memoize and React hooks."],
code:R`function counter() {
  let n = 0;              // private
  return { inc: () => ++n, get: () => n };
}
const a = counter(), b = counter();
a.inc(); a.inc(); b.inc();
console.log(a.get(), b.get()); // 2 1`,
detail:["When a function is created, it keeps a hidden link to the scope it was written in. When it later needs a variable, it looks in its own scope first, then follows that link outwards. This is called lexical scope: where the code is written decides what it can see, not where it is called from.",
"Normally a function's local variables can be thrown away once it returns. If an inner function still points to them, JavaScript keeps them alive. That is all a closure is: variables that stay because something can still reach them."],
explain:["`counter()` creates `n` and returns two functions. Both of them can reach that same `n`.","Nothing outside can read or change `n` directly. The only ways in are `inc` and `get`, which makes it private.","`a` and `b` come from two separate calls, so each has its own `n`. Calling `a.inc()` twice doesn't affect `b`.","The result is `2 1`: `a` was increased twice and `b` once."],
examples:[
{title:"The loop question, and two fixes",code:R`for (var i = 0; i < 3; i++)
  setTimeout(() => console.log("var", i));     // 3 3 3

for (let j = 0; j < 3; j++)
  setTimeout(() => console.log("let", j));     // 0 1 2

for (var k = 0; k < 3; k++)
  (copy => setTimeout(() => console.log("iife", copy)))(k); // 0 1 2`,
explain:["The timers run only after the loop has finished. With `var` there is one shared `i`, and by then it is 3.","`let` creates a new `j` for every turn of the loop, so each callback remembers its own number.","The last version is how it was done before `let`: calling a function straight away copies the current value into `copy`."]},
{title:"Memoize: remember earlier answers",code:R`function memoize(fn) {
  const cache = new Map();
  return n => {
    if (cache.has(n)) return cache.get(n);
    const result = fn(n);
    cache.set(n, result);
    return result;
  };
}
const square = memoize(n => {
  console.log("working");
  return n * n;
});
square(4); // prints "working", returns 16
square(4); // returns 16 straight from the cache`,
explain:["`cache` is created once, when `memoize` is called. The returned function closes over it, so it survives between calls.","The first `square(4)` isn't in the cache, so the real function runs and the answer is stored.","The second call finds 4 in the cache and never runs the real function.","This version supports one argument. For several, you need a key built from all of them."]}],
trap:"`for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` prints 3 3 3, because all three callbacks share one `i`. With `let`, each loop gets its own `i`, so it prints 0 1 2.",
tryit:"Write `once(fn)`: it runs `fn` the first time and returns that same result on every later call.",
qa:[["What is a closure?","A function together with the variables around it at the time it was created. It can still use them after the outer function returns."],
["How can a closure cause a memory leak?","As long as the inner function is reachable (say, an event listener never removed), the variables it uses can't be garbage collected. Remove the listener or drop the reference."],
["What is a stale closure in React?","An effect or callback that still sees state from an old render. Fix it with the right dependencies or a functional update: `setCount(c => c + 1)`."]]},

"event-loop": {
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
detail:["The call stack holds the function that is running now. Slow things such as timers, network calls and clicks are handled by the browser or Node, outside your JavaScript. When they finish, their callback is placed in a queue and waits.","There are two kinds of queue. The microtask queue has priority: it is emptied completely, including jobs added while emptying it. Only then does one macrotask run. After that the microtask queue is checked again."],
explain:["`A` is plain synchronous code, so it prints first. `B` goes to the macrotask queue and `C` to the microtask queue.","The async function starts at once and prints `D`. At `await` it pauses, and the rest of it becomes a microtask behind `C`.","`F` is still synchronous, so it prints before anything that is waiting.","The stack is now empty. Microtasks run in order (`C`, `E`), then the timer prints `B`."],
examples:[
{title:"Microtasks added by microtasks",code:R`setTimeout(() => console.log("timer 1"));
setTimeout(() => console.log("timer 2"));

Promise.resolve()
  .then(() => {
    console.log("micro 1");
    queueMicrotask(() => console.log("micro 2"));
  })
  .then(() => console.log("micro 3"));
// micro 1, micro 2, micro 3, timer 1, timer 2`,
explain:["Both timers are ready, but they must wait until no microtasks are left.","`micro 1` adds `micro 2` to the queue. When that callback finishes, the second `.then` is added behind it, so `micro 3` comes last.","Work added during the microtask step still runs in that same step. That is why an endless chain can freeze a page."]},
{title:"Keep the page alive during heavy work",code:R`const pause = () => new Promise(r => setTimeout(r));

async function processAll(rows, work) {
  for (let i = 0; i < rows.length; i++) {
    work(rows[i]);
    if (i % 500 === 499) await pause();
  }
}`,
explain:["One long loop would hold the stack, so clicks and painting would have to wait until it ends.","After every 500 rows, `await pause()` gives up the stack. The rest continues in a later macrotask.","`setTimeout` matters here. `await Promise.resolve()` would only queue a microtask, and the browser would still get no chance to paint."]}],
trap:"Code in an `async` function before the first `await` runs immediately, not later. That is why D comes before F.",
tryit:"Cover the answer above and predict the order. Then put a `setTimeout` inside the `.then` and predict again.",
qa:[["Why does a promise run before `setTimeout(fn, 0)`?","Promise callbacks are microtasks. All microtasks run before the next macrotask, and timers are macrotasks."],
["Can microtasks block the page?","Yes. If a microtask keeps adding more microtasks, the queue never empties, so timers and painting never get a turn."],
["How do you handle a heavy calculation?","Split it into chunks with `setTimeout`, or move it to a Web Worker (browser) or worker thread (Node)."]]},

"promises": {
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
detail:["A promise has three states: pending, fulfilled and rejected. Once it is fulfilled or rejected it never changes again. `.then` always returns a new promise, which is why calls can be chained: whatever you return becomes the next value.","`async/await` is a nicer way to write the same thing. An `async` function always returns a promise, and `await` pauses only that function, not the whole program. A rejected promise at an `await` behaves like a thrown error, so `try/catch` works."],
explain:["In the slow version, `getJobs` isn't called until `getUser` has finished. If each takes 1 second, the total is 2.","In the fast version, both calls are made before anything is awaited, so the total is about 1 second. `Promise.all` returns the results in the order you passed them.","`allSettled` never rejects. Each result has a `status`, plus a `value` or a `reason`, so you can list exactly which emails failed."],
examples:[
{title:"Error handling with fetch",code:R`async function loadUser(id) {
  try {
    const res = await fetch("/api/users/" + id);
    if (!res.ok) throw new Error("Status " + res.status);
    return await res.json();
  } catch (e) {
    console.error("Could not load user", e.message);
    return null;
  } finally {
    hideSpinner();
  }
}`,
explain:["`res.ok` is true only for status 200 to 299. A 404 doesn't throw by itself, so we throw.","`return await` matters inside `try`. Without `await`, a failure while reading the JSON would happen after we had left the block, and `catch` would miss it.","`finally` runs on success and on failure, even after a `return`. It is the right place to clean up."]},
{title:"Run many jobs, only a few at a time",code:R`async function runLimited(jobs, limit) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}
// runLimited(emails.map(e => () => send(e)), 5)`,
explain:["`jobs` is a list of functions, not promises. A promise has already started, but a function starts only when we call it.","We start `limit` workers. Each takes the next job number, finishes that job, then takes another.","`const i = next++` is safe because JavaScript runs one thing at a time, so two workers never get the same number.","Saving to `results[i]` keeps the original order, whichever job finishes first."]}],
trap:"`fetch` does not reject on 404 or 500, only on network failure. Check `res.ok` yourself.",
tryit:"Write `retry(fn, times, delay)` that calls an async function again when it fails.",
qa:[["`all` or `allSettled` for sending 100 emails?","`allSettled`, so one failure doesn't hide the other 99 results. For large lists, also limit how many run at once."],
["Does `Promise.all` cancel the rest when one fails?","No. It rejects right away, but the others keep running. To cancel a fetch, use `AbortController`."],
["Why does `forEach` with `async` not wait?","`forEach` ignores the returned promises. Use `for...of` for one by one, or `Promise.all(list.map(...))` for parallel."]]},

"this-keyword": {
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
detail:["To find `this`, look at the call, not at the function. Check in this order: was it called with `new`? Was it called with `call`, `apply` or `bind`? Was there an object before the dot? If none of these apply, it is a plain call.","Arrow functions skip all these rules. They use `this` from the code around them, just like any other outer variable. This makes them good for callbacks inside methods, and a poor choice for the methods themselves."],
explain:["`user.normal()` has an object before the dot, so `this` is `user`.","In `later`, the arrow inside `map` has no `this` of its own. It uses the one from `later`, which was called on `user`.","`const f = user.normal` copies only the function. The link to `user` is gone.","`call` runs it once with the object you give. `bind` returns a new function that is fixed to `user`, and the last `()` runs it."],
examples:[
{title:"Losing this in a callback",code:R`class Timer {
  seconds = 0;
  tick() { this.seconds++; }
  startBroken() { setInterval(this.tick, 1000); }
  start() { setInterval(() => this.tick(), 1000); }
}`,
explain:["`startBroken` hands over the bare function. When the timer calls it later, there is no `timer.` before the dot, so `this` is not the Timer.","In `start`, the arrow keeps `this` from `start`, then calls `this.tick()` as a proper method call.","`setInterval(this.tick.bind(this), 1000)` would also work."]},
{title:"Write your own bind",code:R`Function.prototype.myBind = function (ctx, ...first) {
  const fn = this;
  return function (...rest) {
    return fn.call(ctx, ...first, ...rest);
  };
};
function greet(word, mark) { return word + " " + this.name + mark; }
const hi = greet.myBind({ name: "Asha" }, "Hi");
hi("!"); // "Hi Asha!"`,
explain:["We call `greet.myBind(...)`, so inside `myBind`, `this` is the `greet` function. We save it in `fn`.","The returned function remembers `fn`, `ctx` and `first` through a closure.","`first` holds arguments given early (`\"Hi\"`) and `rest` holds those given later (`\"!\"`). They are joined in that order.","The real `bind` also supports `new`. Mention that in an interview, even if you don't write it."]}],
trap:"Passing `user.normal` as a callback loses `this`. Pass `() => user.normal()` or `user.normal.bind(user)`.",
tryit:"Write your own `myBind` on `Function.prototype` that also supports extra arguments.",
qa:[["Can you change an arrow function's `this` with `call`?","No. Arrows have no `this` of their own, so call, apply and bind can't change it."],
["Difference between call and apply?","Only how arguments are passed: call takes them one by one, apply takes an array."],
["What happens if you bind twice?","The first bind wins. A bound function's `this` can't be bound again."]]},

"debounce-throttle": {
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
detail:["Think of a lift door. Debounce is the door that restarts its wait each time someone walks in, and closes only when people stop coming. Throttle is a train that leaves at most once every 10 minutes, however many people arrive.","Typing \"react\" fires 5 input events. Without a limit that is 5 API calls, and 4 are wasted. With a 300 ms debounce there is one. For scrolling, debounce would do nothing until the user stops, so throttle fits better because you want regular updates."],
explain:["`t` lives in the outer function, so every call of the returned function shares the same timer.","In `debounce`, each call cancels the waiting timer and starts a new one. `fn` runs only when no call arrives for `ms`.","In `throttle`, `last` stores when `fn` last ran. Calls that come too early are dropped.","The returned functions are normal functions, not arrows, so `fn.apply(this, args)` can pass on the caller's `this` and arguments."],
examples:[
{title:"Debounce with cancel",code:R`function debounce(fn, ms) {
  let t;
  function run(...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  }
  run.cancel = () => clearTimeout(t);
  return run;
}
const save = debounce(text => console.log("saved", text), 500);
save("a"); save("ab"); save("abc"); // only "saved abc"
// save.cancel() would stop it`,
explain:["Functions are objects, so we can attach `cancel` to `run`. Both share the same `t`.","Three quick calls set three timers, but the first two are cleared. Only the last value is saved.","Call `cancel` when the user leaves the page or closes the form, so nothing runs afterwards."]},
{title:"Throttle that keeps the last call",code:R`function throttle(fn, ms) {
  let waiting = false, latest = null;
  return function run(...args) {
    if (waiting) { latest = args; return; }
    fn.apply(this, args);
    waiting = true;
    setTimeout(() => {
      waiting = false;
      if (latest) { const a = latest; latest = null; run.apply(this, a); }
    }, ms);
  };
}`,
explain:["The simple version can miss the final event, so a scroll position could end up slightly wrong.","Here, calls made during the wait aren't lost. The newest arguments are kept in `latest`.","When the wait ends, if something was saved, it runs once more and a new wait begins."]}],
trap:"In React, creating `debounce(...)` directly in the component body makes a new timer each render, so it stops debouncing. Keep it in `useMemo` or `useRef`, or debounce the value in an effect.",
tryit:"Add a `cancel()` method to debounce. Then write both again from an empty file.",
qa:[["Which one for a search box?","Debounce, usually around 300 ms, so you call the API after the user stops typing."],
["Debounce is there but old results still appear. Why?","Responses can come back out of order. Cancel the old request with `AbortController` or ignore outdated responses."],
["What is a leading debounce?","It runs on the first call, then ignores calls until things go quiet. Useful against double clicks."]]},

"scope-hoisting": {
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
detail:["JavaScript handles each scope in two steps. First it registers every declaration. Then it runs the code line by line. Hoisting is just the effect of the first step: names are known before their line is reached.","`==` tries to convert both sides to the same type before comparing, and the rules are hard to remember. `===` never converts. Objects and arrays are compared by reference with both: two separate objects with the same content are not equal."],
explain:["`var a` is registered first with the value `undefined`, so logging it early gives `undefined` and not an error.","`hi` is a function declaration. It is hoisted together with its body, so calling it early works.","`b` is registered too, but it can't be read before its line. That gap is the temporal dead zone.","`const o` fixes the variable, not the object. Changing `o.x` is fine, but `o = {}` would throw."],
examples:[
{title:"Scope: which x is used?",code:R`let x = "outer";
function show() {
  console.log(x);      // "outer"
  if (true) {
    let x = "block";
    var y = "leaks out";
    console.log(x);    // "block"
  }
  console.log(y);      // "leaks out"
}
show();`,
explain:["The first log finds no `x` in the function, so it looks outside and finds `\"outer\"`.","The `let x` in the `if` block is a separate variable that exists only between those braces.","`var y` ignores the block and belongs to the whole function, so it can still be read after the `if`."]},
{title:"Copies: shared or separate?",code:R`const a = { name: "Asha", tags: ["js"] };
const shallow = { ...a };
const deep = structuredClone(a);

shallow.name = "Ravi";
shallow.tags.push("sql");

a.name;     // "Asha"
a.tags;     // ["js", "sql"]
deep.tags;  // ["js"]`,
explain:["Spread copies only the first level. `name` is a string, so changing it in the copy leaves `a` alone.","`tags` is an array, so what gets copied is the reference. Both objects point to the same array, and `push` shows up in both.","`structuredClone` copied every level, so `deep` is not affected.","This is behind many React bugs, where nested state is changed by accident."]}],
trap:"`{...obj}` is a shallow copy. Nested objects are still shared. Use `structuredClone(obj)` for a deep copy.",
tryit:"Explain aloud why `typeof null` is `\"object\"` and how you would check for null safely.",
qa:[["Are `let` and `const` hoisted?","Yes, but they stay uninitialised until their line runs. Using them earlier throws."],
["`??` versus `||`?","`||` falls back for any falsy value, including 0 and empty string. `??` falls back only for null and undefined."],
["When is `==` reasonable?","`x == null` checks for both null and undefined. Otherwise use `===`."]]},

"polyfills": {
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
detail:["Interviewers care about three things: do you know the exact behaviour, do you handle edge cases, and can you explain as you type. Start by saying what goes in and what comes out, then write the simple case, then add the edge cases.","Never add these to real prototypes in production code. It can clash with other libraries or with future JavaScript features. In an interview, it is fine to do it because you were asked to."],
explain:["In `myMap`, `this` is the array it was called on. That is why it must be a normal function and not an arrow.","`if (i in this)` skips empty slots, as the real `map` does. `fn` receives the value, the index and the whole array.","`Promise.resolve(p)` lets the list contain plain values as well as promises.","`left` counts how many are still pending. When it reaches 0 we resolve. The first failure calls `reject`, and later calls are ignored because a promise settles only once."],
examples:[
{title:"Flatten and reduce",code:R`function flatten(arr, depth = 1) {
  const out = [];
  for (const x of arr) {
    if (Array.isArray(x) && depth > 0) out.push(...flatten(x, depth - 1));
    else out.push(x);
  }
  return out;
}
flatten([1, [2, [3, [4]]]], 2); // [1, 2, 3, [4]]

Array.prototype.myReduce = function (fn, ...init) {
  let i = 0, acc;
  if (init.length) acc = init[0];
  else if (!this.length) throw new TypeError("Empty array, no start value");
  else acc = this[i++];
  for (; i < this.length; i++) acc = fn(acc, this[i], i, this);
  return acc;
};
[1, 2, 3].myReduce((a, b) => a + b); // 6`,
explain:["`flatten` calls itself for each inner array, with `depth` reduced by one. At depth 0, arrays are kept as they are.","In `myReduce`, `...init` tells us whether a start value was passed at all, even if it was `undefined`.","With no start value, the first item becomes the start and the loop begins at the second.","An empty array with no start value throws, the same as the built-in."]},
{title:"Event emitter",code:R`class Emitter {
  #map = new Map();
  on(name, fn) {
    if (!this.#map.has(name)) this.#map.set(name, new Set());
    this.#map.get(name).add(fn);
    return () => this.off(name, fn);
  }
  off(name, fn) { this.#map.get(name)?.delete(fn); }
  emit(name, ...args) {
    for (const fn of [...(this.#map.get(name) || [])]) fn(...args);
  }
}
const e = new Emitter();
const stop = e.on("save", id => console.log("saved", id));
e.emit("save", 7); // saved 7
stop();
e.emit("save", 8); // nothing`,
explain:["The map stores one `Set` of listeners for each event name. A Set makes removal easy and ignores the same function added twice.","`on` returns a function that removes the listener. React effects can return it directly as their cleanup.","`emit` loops over a copy of the set, so a listener that adds or removes others can't disturb the loop.","`#map` is a private field. Code outside the class can't touch it."]},
{title:"Deep clone with circular links",code:R`function clone(x, seen = new WeakMap()) {
  if (x === null || typeof x !== "object") return x;
  if (seen.has(x)) return seen.get(x);
  if (x instanceof Date) return new Date(x);
  const copy = Array.isArray(x) ? [] : {};
  seen.set(x, copy);
  for (const k of Object.keys(x)) copy[k] = clone(x[k], seen);
  return copy;
}
const a = { d: { n: 1 } };
a.self = a;
const b = clone(a);
b.self === b; // true
b.d === a.d;  // false`,
explain:["Simple values are returned as they are. This also ends the recursion.","`seen` remembers which copy belongs to which original. When `a.self` points back to `a`, we return the copy already made and avoid looping forever.","The copy is saved in `seen` before its children are visited. Doing it after would be too late.","This handles plain objects, arrays and dates. Map, Set and class instances need extra cases."]}],
trap:"In `promiseAll`, checking `out.length === items.length` is wrong: if the last one finishes first, length is already full. Count down instead.",
tryit:"From an empty file, write `flatten(arr, depth)` and an `EventEmitter` with on, off and emit.",
qa:[["How do you deep clone an object?","`structuredClone` handles nested data, dates and circular links, but not functions. By hand: recursion plus a WeakMap for circular links."],
["What is wrong with `JSON.parse(JSON.stringify(x))`?","It drops undefined and functions, turns dates into strings, and throws on circular links."],
["What does `Promise.all([])` give?","It fulfils with an empty array. People often forget this case and the promise never settles."]]},

"prototypes": {
idea:"Every object has a hidden link to another object, its prototype. If a property isn't found on the object, JavaScript looks on the prototype, and so on up the chain.",
detail:["This is how all arrays can use `map` without each one storing its own copy. The method lives once on `Array.prototype`, and every array links to it.","`class` is a cleaner way to write the same system. Methods go on the prototype and are shared. Fields such as `count = 0` are created on each object. `extends` links one prototype to another."],
points:["`Object.getPrototypeOf(obj)` gives an object's prototype. `Fn.prototype` is the object that `new Fn()` links to.","Reading goes up the chain. Writing normally creates the property on the object itself.","`super(...)` must be called before using `this` in a child constructor.","`#name` is truly private. A leading underscore is only a convention."],
code:R`class Animal {
  constructor(name) { this.name = name; }
  speak() { return this.name + " makes a sound"; }
}
class Dog extends Animal {
  speak() { return super.speak() + ": woof"; }
}
const d = new Dog("Bruno");
d.speak();                 // "Bruno makes a sound: woof"
d.hasOwnProperty("name");  // true
d.hasOwnProperty("speak"); // false
Object.getPrototypeOf(d) === Dog.prototype; // true`,
explain:["`Dog` has no constructor, so JavaScript passes the arguments to `Animal`, which sets `name` on the new object.","`d.speak()` isn't on `d`, so JavaScript looks on `Dog.prototype` and finds it there.","`super.speak()` runs the parent's version, but `this` is still `d`.","`name` belongs to `d` itself, while `speak` is shared through the prototype."],
examples:[
{title:"What new does, step by step",code:R`function myNew(Fn, ...args) {
  const obj = Object.create(Fn.prototype);
  const result = Fn.apply(obj, args);
  const isObject = result !== null &&
    (typeof result === "object" || typeof result === "function");
  return isObject ? result : obj;
}
function User(name) { this.name = name; }
User.prototype.hi = function () { return "Hi " + this.name; };
myNew(User, "Asha").hi(); // "Hi Asha"`,
explain:["Step 1: make an empty object linked to `Fn.prototype`, so it can find the shared methods.","Step 2: run the function with `this` set to that object, so it can fill in the properties.","Step 3: return the object, unless the constructor itself returned an object.","This works for old style constructor functions. A `class` refuses to be called without `new`."]}],
trap:"Putting an array or object on the prototype. It is shared, so when one instance pushes to it, all of them see the change. Create it in the constructor or as a class field.",
tryit:"Write `myInstanceOf(obj, Fn)` by walking up with `Object.getPrototypeOf` until you find `Fn.prototype` or reach null.",
qa:[["Is JavaScript class based?","It is prototype based. `class` is mostly nicer syntax over prototypes, plus a few extras such as private fields."],["`__proto__` versus `prototype`?","`prototype` is a property on constructor functions. `__proto__` is an old way to reach an object's own link. Use `Object.getPrototypeOf` instead."],["When do you prefer composition to inheritance?","When you want to share behaviour, not describe a true \"is a\" relationship. Small functions or objects combined together are easier to change than a deep class tree."]]},

"array-methods": {
idea:"These methods describe what you want from a list, so you don't write the loop. Most return a new array and leave the original alone.",
detail:["Choose by the shape of the answer. Same length, changed items: `map`. Fewer items: `filter`. One item: `find`. Yes or no: `some` or `every`. Anything else, such as a total or an object: `reduce`.","Know which methods change the original: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse` and `fill`. In React this matters, because changing state directly can stop a re-render. `toSorted`, `toReversed` and `toSpliced` are the safe versions."],
points:["`map` and `filter` can be chained, because each returns an array.","Always give `reduce` a start value, so an empty list works.","`sort()` compares as text by default: `[10, 9, 1].sort()` gives 1, 10, 9.","`forEach` returns nothing and can't be stopped early. Use `for...of` when you need `break`."],
code:R`const orders = [
  { id: 1, city: "Pune", total: 500, paid: true },
  { id: 2, city: "Delhi", total: 200, paid: false },
  { id: 3, city: "Pune", total: 300, paid: true },
];
const paidTotal = orders
  .filter(o => o.paid)
  .map(o => o.total)
  .reduce((sum, t) => sum + t, 0);
paidTotal; // 800

const byPrice = [...orders].sort((a, b) => b.total - a.total);
byPrice.map(o => o.id); // [1, 3, 2]`,
explain:["`filter` keeps orders 1 and 3. `map` turns them into `[500, 300]`. `reduce` adds them up, starting from 0.","The compare function returns a negative number to put `a` first and a positive number to put `b` first. `b - a` sorts from high to low.","`[...orders]` makes a copy first, because `sort` changes the array it is called on."],
examples:[
{title:"Group and count with reduce",code:R`const words = ["js", "sql", "js", "react", "js"];
const counts = words.reduce((acc, w) => {
  acc[w] = (acc[w] || 0) + 1;
  return acc;
}, {});
counts; // { js: 3, sql: 1, react: 1 }

const people = [{ n: "Asha", t: "A" }, { n: "Ravi", t: "B" }, { n: "Meera", t: "A" }];
const teams = people.reduce((acc, p) => {
  (acc[p.t] ??= []).push(p.n);
  return acc;
}, {});
teams; // { A: ["Asha", "Meera"], B: ["Ravi"] }`,
explain:["`acc` starts as the empty object passed at the end. Each step updates it and returns it for the next step.","`(acc[w] || 0) + 1` handles the first time a word appears, when there is no count yet.","`??=` creates the array only if that team has none, then we push into it.","Forgetting `return acc` is the usual bug: on the next step `acc` is undefined."]}],
trap:"`[\"1\", \"2\", \"3\"].map(parseInt)` gives `[1, NaN, NaN]`. `map` also passes the index, and `parseInt` reads it as the number base. Use `.map(Number)`.",
tryit:"From the orders list, build an object with the total amount per city, using a single `reduce`.",
qa:[["`map` or `forEach`?","`map` when you need the new array. `forEach` when you only want to do something with each item."],["Is chaining `filter` and `map` slow?","It loops twice, which rarely matters. For very large lists, one loop or one `reduce` avoids the extra array."],["`find` versus `filter`?","`find` stops at the first match and returns the item or undefined. `filter` checks everything and always returns an array."]]},

"map-set-weakmap": {
idea:"`Map` stores key and value pairs with any type of key. `Set` stores unique values. The weak versions don't stop their keys from being garbage collected.",
detail:["A plain object turns its keys into strings, so `obj[1]` and `obj[\"1\"]` are the same. A `Map` keeps them separate, remembers insertion order, knows its `size`, and has no inherited keys such as `toString`.","Checking `set.has(x)` takes about the same time however many items there are. `array.includes(x)` has to look through the list. Replacing one with the other often turns a slow solution into a fast one in DSA rounds."],
points:["Object: fixed shape, JSON data. Map: keys added and removed while running.","`[...new Set(list)]` removes duplicates.","Objects as keys are matched by reference, not by content.","WeakMap keys must be objects (or unregistered symbols), and you can't loop over them."],
code:R`const seen = new Set([3, 1, 3, 2, 1]);
[...seen];       // [3, 1, 2]
seen.has(2);     // true

const visits = new Map();
const user = { id: 1 };
visits.set(user, 5);
visits.set("1", "text");
visits.set(1, "number");
visits.get(user);        // 5
visits.get({ id: 1 });   // undefined
visits.size;             // 3`,
explain:["The Set keeps the first copy of each value and drops the repeats. Order is kept.","`\"1\"` and `1` are different keys in a Map. In an object, one would overwrite the other.","`visits.get({ id: 1 })` creates a new object. It looks the same but is a different reference, so nothing is found."],
examples:[
{title:"LRU cache using a Map",code:R`class LRU {
  constructor(max) { this.max = max; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  put(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.max)
      this.map.delete(this.map.keys().next().value);
  }
}
const c = new LRU(2);
c.put("a", 1); c.put("b", 2);
c.get("a");      // 1, so "b" is now the oldest
c.put("c", 3);   // removes "b"
c.get("b");      // -1`,
explain:["A Map remembers insertion order, so the first key is always the one used longest ago.","`get` deletes the key and adds it again, which moves it to the end, the most recent place.","When there are too many items, `keys().next().value` gives the oldest key and we remove it.","This solves LeetCode 146. Interviewers may then ask for the linked list version."]}],
trap:"`JSON.stringify(new Map([[\"a\", 1]]))` gives `{}`. Convert it first with `Object.fromEntries(map)` or `[...map]`.",
tryit:"Write `intersection(a, b)` for two arrays, without duplicates, in linear time.",
qa:[["When would you use a WeakMap?","To attach data to an object you don't own, such as a DOM element or a cache per object. When the object goes away, the data does too."],["Why can't you loop over a WeakMap?","Its entries can disappear at any time when memory is cleaned, so a list of them would be unreliable."],["How does a Set compare values?","Like `===`, except that NaN equals NaN. Objects are equal only if they are the same reference."]]},

"generators-iterators": {
idea:"An iterator gives values one at a time through `next()`. A generator is a function that can pause at `yield` and continue later, which makes iterators easy to write.",
detail:["`for...of`, spread and destructuring all work on anything with a `Symbol.iterator` method. Arrays, strings, Maps and Sets have one. Plain objects don't, which is why `for...of` fails on them.","Generators are lazy: a value is worked out only when someone asks. This allows endless sequences, and lets you read big data without loading it all. `async function*` does the same for data that arrives over time, such as API pages."],
points:["`next()` returns `{ value, done }`.","`yield` sends a value out and pauses. `yield*` passes on all values from another iterable.","Calling a generator function runs none of its code. The first `next()` starts it.","Use `for await...of` to read an async generator."],
code:R`function* ids() {
  let n = 1;
  while (true) yield n++;
}
const gen = ids();
gen.next();  // { value: 1, done: false }
gen.next();  // { value: 2, done: false }

function* take(iterable, count) {
  if (count <= 0) return;
  for (const x of iterable) {
    yield x;
    if (--count === 0) return;
  }
}
[...take(ids(), 3)]; // [1, 2, 3]`,
explain:["`while (true)` is safe here, because the function stops at every `yield` until it is asked again.","`gen` remembers where it stopped and the value of `n`, so the second call gives 2.","`take` passes on values until it has given enough, then returns. That ends the loop.","`[...ids()]` on its own would never finish. `take` puts a limit on it."],
examples:[
{title:"Read every page of an API",code:R`async function* allJobs() {
  let page = 1;
  while (true) {
    const res = await fetch("/api/jobs?page=" + page++);
    if (!res.ok) throw new Error("Status " + res.status);
    const { items, hasMore } = await res.json();
    yield* items;
    if (!hasMore) return;
  }
}
for await (const job of allJobs()) {
  if (job.title.includes("React")) {
    console.log(job);
    break;
  }
}`,
explain:["The code using it sees one simple list of jobs. Paging is hidden inside the generator.","`yield* items` gives out the jobs of the current page one by one.","The next page is fetched only when the loop needs more. After `break`, no further requests are made."]}],
trap:"A generator can be used only once. After the first `[...gen]`, a second one gives an empty array. Call the generator function again for a fresh one.",
tryit:"Make a `Range` class so that `[...new Range(1, 5)]` gives `[1, 2, 3, 4, 5]`.",
qa:[["Iterable versus iterator?","An iterable has `Symbol.iterator`, which returns an iterator. The iterator has `next()`. Generator objects are both."],["Where are generators used in real code?","Reading pages or streams, lazy sequences, and libraries such as redux-saga."],["How are generators related to async/await?","Both pause a function and continue it later. Before async/await existed, libraries used generators with promises to get the same effect."]]},

"dom-events": {
idea:"A click on an element also travels through its parents. You can use this to handle many items with one listener on the parent.",
detail:["An event moves in three phases: down from the document to the target (capturing), at the target, then back up (bubbling). Listeners run during bubbling unless you pass `{ capture: true }`.","Delegation means putting one listener on a parent and checking what was clicked. It uses less memory than a listener per row, and it also works for rows added later."],
points:["`event.target`: what was actually clicked. `event.currentTarget`: where the listener is attached.","`preventDefault()` stops the browser's own action. `stopPropagation()` stops the event from travelling further.","`focus` and `blur` don't bubble. `focusin` and `focusout` do.","`{ once: true }` removes the listener after one call. `{ passive: true }` helps smooth scrolling."],
code:R`const list = document.querySelector("#todos");

list.addEventListener("click", event => {
  const button = event.target.closest("button[data-id]");
  if (!button || !list.contains(button)) return;
  removeTodo(button.dataset.id);
});

// works for rows added later too
list.insertAdjacentHTML("beforeend",
  '<li>Read <button data-id="9"><b>x</b></button></li>');`,
explain:["There is one listener on the list, however many buttons it holds.","The user may click the `<b>` inside the button. `closest` walks up from there to find the button itself.","If the click was on empty space, `closest` returns null and we stop.","`data-id` in the HTML is read as `dataset.id` in JavaScript."],
examples:[
{title:"The order events travel in",code:R`// <div id="outer"><button id="inner">Click</button></div>
const log = text => () => console.log(text);

outer.addEventListener("click", log("outer capture"), { capture: true });
outer.addEventListener("click", log("outer bubble"));
inner.addEventListener("click", log("inner"));

// click the button:
// outer capture, inner, outer bubble`,
explain:["The event starts at the top and goes down, so the capture listener on `outer` runs first.","It reaches the button, then travels back up, where the normal listener on `outer` runs.","If `inner` called `event.stopPropagation()`, `outer bubble` would not print."]},
{title:"Load more when the user nears the end",code:R`const observer = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting) loadMore();
}, { rootMargin: "300px" });

observer.observe(document.querySelector("#end"));
// later: observer.disconnect();`,
explain:["We watch a small empty element placed after the list. When it comes near the screen, more items load.","`rootMargin: \"300px\"` starts loading 300 px early, so the user rarely waits.","This is lighter than a scroll listener, because the browser does the checking and calls you only when something changes."]}],
trap:"Using `innerHTML` with text typed by users. It can run their script on your page (XSS). Use `textContent`, or clean the HTML first.",
tryit:"Build a dropdown that closes when you click outside it, using one listener on `document` and `contains`.",
qa:[["Does React attach a listener to every element?","No. For most events React uses delegation and attaches them at the root container."],["How do you remove a listener?","Pass the same function reference to `removeEventListener`, or pass an `AbortController` signal when adding it and call `abort()`."],["Why do some listeners make scrolling slow?","For touch and wheel events, the browser may wait to see if you call `preventDefault`. `{ passive: true }` promises that you won't."]]},

"error-handling-modules": {
idea:"Errors travel up until something catches them. Modules keep each file's variables private and share only what you export.",
detail:["Catch an error only where you can do something useful: retry, show a message, or add details. Otherwise let it travel up to one central place. An empty `catch` hides bugs.","ES modules (`import`) are read before the code runs, so tools can find and remove unused exports (tree shaking). CommonJS (`require`) loads while running. Each module's code runs once, and every importer shares the same result."],
points:["Throw `Error` objects, not strings, so you get a stack trace.","`new Error(\"message\", { cause: e })` keeps the original error.","`try/catch` doesn't catch errors inside a `setTimeout` callback, or in a promise you didn't await.","`import()` loads a module on demand and returns a promise."],
code:R`class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);
    this.name = "HttpError";
    this.status = status;
  }
}
function parseBody(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new HttpError(400, "Body is not valid JSON", { cause: e });
  }
}
try {
  parseBody("{oops");
} catch (e) {
  if (!(e instanceof HttpError)) throw e;
  console.log(e.status, e.message); // 400 Body is not valid JSON
}`,
explain:["`HttpError` adds a `status`, so the code that catches it can decide what to send back.","`parseBody` turns a low-level error into one that makes sense to the caller. `cause` keeps the original for debugging.","The last `catch` handles only what it understands. Anything else is thrown again, so real bugs aren't hidden."],
examples:[
{title:"Named, default and on-demand imports",code:R`// math.js
export const add = (a, b) => a + b;
export default function multiply(a, b) { return a * b; }

// app.js
import multiply, { add } from "./math.js";
console.log(add(2, 3), multiply(2, 3)); // 5 6

button.onclick = async () => {
  const { drawChart } = await import("./chart.js");
  drawChart();
};`,
explain:["Named exports are imported in braces with their exact name. A default export has no fixed name, so you choose one.","`chart.js` is downloaded only on the first click, which keeps the first page load small.","Later clicks reuse the loaded module. It is not downloaded or run again."]}],
trap:"`try { setTimeout(() => { throw new Error(\"x\") }) } catch {}` catches nothing. The callback runs later, when the `try` block has already finished.",
tryit:"Write `safe(promise)` that returns `[null, value]` on success and `[error, null]` on failure.",
qa:[["What is an unhandled rejection?","A promise that failed with nobody catching it. In Node it ends the process by default."],["`import` versus `require`?","`import` is the standard, is analysed before running and allows top-level await. `require` is the older Node way and runs like a normal function call."],["What is a circular import?","Two files import each other, so one runs before the other is ready. Move the shared part into a third file."]]},
};
