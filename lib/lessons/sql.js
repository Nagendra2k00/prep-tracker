// PostgreSQL lessons, by id. Titles and times are in ../content.js. Fields are explained in ./index.js.
const R = String.raw;
export default {
"sql-joins": {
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
detail:["Picture the join as a new, wider table. For each row on the left, the database looks for matching rows on the right and puts them side by side. If there are three matches, the left row appears three times. Most wrong totals come from forgetting this.","`GROUP BY` then folds rows with the same value into one. Every column in SELECT must either be in the GROUP BY or be inside a function such as `COUNT` or `SUM`, because the database needs one value per group."],
explain:["`LEFT JOIN` keeps every job. A job with no selected candidate gets NULL in the `a` columns.","The status check is in `ON`, so it decides what counts as a match and doesn't remove any job.","`COUNT(a.id)` skips NULLs, so such a job shows 0. `COUNT(*)` would wrongly show 1.","In the second query, `NOT EXISTS` keeps candidates for whom the inner query finds nothing. `SELECT 1` is only a habit, since the value isn't used."],
examples:[
{title:"Same data, two joins",code:R`-- jobs: 1 React, 2 Node     applications: job 1 (Asha), job 1 (Ravi)

SELECT j.title, a.name FROM jobs j
JOIN applications a ON a.job_id = j.id;
-- React | Asha
-- React | Ravi

SELECT j.title, a.name FROM jobs j
LEFT JOIN applications a ON a.job_id = j.id;
-- React | Asha
-- React | Ravi
-- Node  | NULL`,
explain:["`JOIN` alone means `INNER JOIN`. Node has no applications, so it disappears.","`LEFT JOIN` keeps Node and fills the missing side with NULL.","React appears twice in both, because it has two matches. A `SUM(j.salary)` here would count it twice."]},
{title:"WHERE, HAVING and FILTER",code:R`SELECT job_id,
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'selected') AS selected
FROM applications
WHERE created_at >= '2026-01-01'
GROUP BY job_id
HAVING COUNT(*) >= 10
ORDER BY total DESC;`,
explain:["`WHERE` runs first and removes old applications before any counting.","`GROUP BY` makes one row per job, and `COUNT(*)` counts the rows in it.","`FILTER` counts only some of the rows, so you get two different counts in one query.","`HAVING` runs after counting. It can use `COUNT(*)`, which `WHERE` can't."]}],
trap:"Moving `a.status = 'selected'` from ON to WHERE removes the jobs with zero matches. The LEFT JOIN then behaves like an INNER JOIN.",
tryit:"Find emails that appear more than once in `candidates`, with the count.",
qa:[["Why avoid `NOT IN` with a subquery?","If the subquery returns even one NULL, `NOT IN` returns no rows. `NOT EXISTS` is safe."],
["Why is my SUM too high after a join?","The join repeated rows (one to many). Aggregate in a subquery first, then join."],
["UNION versus UNION ALL?","UNION removes duplicates, which costs extra work. Use UNION ALL when duplicates are fine or impossible."]]},

"sql-indexes": {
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
detail:["Without an index, finding one row in ten million means reading them all. A B-tree is a sorted tree with only a few levels, so the database needs just a handful of steps. After finding the place in the index, it goes to the table to get the full row.","A multi-column index is sorted like a phone book: by last name, then by first name. Finding everyone called Sharma is easy. Finding everyone with the first name Asha isn't, because they are spread over the whole book. That is why column order matters."],
explain:["The first index matches the query exactly: rows for one job are together and already sorted by date. The database reads 20 entries and stops, with no sorting.","The second is a partial index. It contains only pending interviews, so it stays small even when millions are finished.","The third stores the lowercase email. An index on plain `email` can't help with `lower(email)`, because the values differ."],
examples:[
{title:"Which queries can use the index?",code:R`CREATE INDEX idx ON orders (customer_id, status, created_at);

WHERE customer_id = 5                                  -- yes
WHERE customer_id = 5 AND status = 'paid'              -- yes
WHERE customer_id = 5 AND created_at > '2026-01-01'    -- partly
WHERE status = 'paid'                                  -- usually no
WHERE customer_id = 5 ORDER BY status, created_at      -- yes, no sort`,
explain:["The index is sorted by customer, then status, then date. It helps most when you use the columns from the left.","In the third case `status` is skipped. The index finds customer 5, then checks the date on all of that customer's entries.","In the fourth, the first column is missing, so paid orders are spread everywhere. Newer versions can sometimes jump through the index, but don't depend on it.","In the last case, the rows are already in the right order."]},
{title:"Index-only scan and search inside text",code:R`-- everything the query needs is in the index
CREATE INDEX idx_user_email ON users (email) INCLUDE (name);
SELECT name FROM users WHERE email = $1;

-- find text anywhere in a column
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_title_trgm ON jobs USING gin (title gin_trgm_ops);
SELECT id FROM jobs WHERE title ILIKE '%react%';`,
explain:["`INCLUDE` stores `name` next to the email. The database can answer from the index and usually skips the table.","A trigram index splits text into groups of three letters, such as `rea`, `eac` and `act`, so it can find a word in the middle.","It needs at least three letters to be useful, and it makes writes slower than a B-tree does."]}],
trap:"PostgreSQL does not index foreign key columns automatically. Only primary keys and unique constraints get an index.",
tryit:"Which index suits `WHERE status = 'active' AND created_at > now() - interval '7 days'`? Explain the column order.",
qa:[["Why might Postgres ignore your index?","The table is small, the query returns a large share of rows, a function wraps the column, types don't match, or statistics are old (run `ANALYZE`)."],
["Does `LIKE '%dev%'` use a B-tree?","No, because the start is unknown. Use a trigram GIN index (`pg_trgm`) or full-text search."],
["Why CONCURRENTLY?","A normal `CREATE INDEX` blocks writes. CONCURRENTLY lets writes continue but is slower and can't run inside a transaction."]]},

"sql-transactions": {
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
detail:["The classic example is a bank transfer: take 100 from A and add 100 to B. If the server stops in between, the money is gone. In a transaction, either both changes are saved or neither is.","Isolation is about people working at the same time. Stricter levels prevent more surprises, but cause more waiting or more retries. Most apps stay on Read Committed and protect the few risky places with a lock or an atomic update."],
explain:["`FOR UPDATE` locks the row. A second transaction that wants the same row waits until this one ends.","In real code, check that `seats` is more than 0 after the SELECT, and `ROLLBACK` if it isn't.","The second version does the check and the change in one statement. The database locks the row for you.","`RETURNING` shows the result. If no row comes back, the slot was already full."],
examples:[
{title:"Transactions in Node with pg",code:R`async function transfer(from, to, amount) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await c.query(
      "UPDATE accounts SET balance = balance - $1 " +
      "WHERE id = $2 AND balance >= $1", [amount, from]);
    if (r.rowCount === 0) throw new Error("Not enough money");
    await c.query("UPDATE accounts SET balance = balance + $1 WHERE id = $2",
      [amount, to]);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}`,
explain:["All queries must use the same connection `c`. With `pool.query`, each could run on a different one, outside the transaction.","`balance >= $1` in the UPDATE stops the balance from going below zero. `rowCount` tells us if it worked.","Any error leads to `ROLLBACK`, so the first update is undone too.","`release` is in `finally`. Forgetting it slowly uses up the pool until the app hangs."]},
{title:"Optimistic locking and job queues",code:R`-- optimistic: save only if nobody changed it
UPDATE jobs SET title = 'Lead developer', version = version + 1
WHERE id = 7 AND version = 3;
-- 0 rows updated: someone else saved first

-- a simple queue: workers never pick the same row
UPDATE tasks SET status = 'running'
WHERE id = (
  SELECT id FROM tasks WHERE status = 'waiting'
  ORDER BY id LIMIT 1
  FOR UPDATE SKIP LOCKED)
RETURNING *;`,
explain:["The edit form loads version 3 and sends it back. If the row is now at version 4, nothing is updated and you can tell the user.","No lock is held while the user is editing, which could take minutes.","In the queue, `SKIP LOCKED` ignores rows taken by other workers, so they don't wait for each other.","This works well as a small job queue without adding Redis or Kafka."]}],
trap:"Read the value in Node, subtract, then write it back: two users can both take the last slot. This is a lost update. Lock the row or use the atomic UPDATE.",
tryit:"Two candidates book the same interview slot at the same moment. Give two ways to stop it.",
qa:[["What is a deadlock?","Two transactions each wait for the other's lock. Postgres cancels one. Prevent it by locking rows in the same order, and retry."],
["Optimistic versus pessimistic locking?","Pessimistic: lock first (`FOR UPDATE`). Optimistic: check a version column when saving and retry if it changed. Optimistic suits rare conflicts."],
["Why keep transactions short?","Long ones hold locks and stop old row versions being cleaned up. Never call an external API inside one."]]},

"sql-explain": {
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
detail:["The planner looks at possible ways to run your query, guesses the cost of each from statistics, and picks the cheapest. `EXPLAIN` shows the chosen plan. `ANALYZE` also runs it, so you see the guess and the real result side by side.","Read the plan from the innermost, most indented line outwards. Look for the step with the most actual time, and for steps that read many rows and then throw most of them away (`Rows Removed by Filter`). Remember that the time shown is per loop."],
explain:["`BUFFERS` shows how much data was read from memory (hit) and from disk (read).","A good plan here is an index scan on `(company_id, created_at DESC, id DESC)` that stops after 20 rows. A Seq Scan followed by a Sort means that index is missing.","The second query starts right after the last row of the previous page, so page 500 is as fast as page 1.","`id` is there to break ties. Without it, rows with the same time could be skipped or repeated."],
examples:[
{title:"Read a plan: before and after",code:R`-- before (shortened)
Limit (actual time=412.0..412.1 rows=20 loops=1)
  -> Sort (actual time=412.0..412.0 rows=20 loops=1)
       -> Seq Scan on jobs (actual time=0.02..398.5 rows=5200 loops=1)
            Filter: (company_id = 5)
            Rows Removed by Filter: 1994800

CREATE INDEX CONCURRENTLY idx_jobs_company
  ON jobs (company_id, created_at DESC, id DESC);

-- after
Limit (actual time=0.03..0.09 rows=20 loops=1)
  -> Index Scan using idx_jobs_company on jobs
       (actual time=0.03..0.08 rows=20 loops=1)
       Index Cond: (company_id = 5)`,
explain:["Before: it read 2 million rows, kept 5,200, sorted them and used only 20.","Almost all the time is in the Seq Scan, so that is the step to fix.","After: the index leads straight to company 5 in the right order. It reads 20 rows and there is no Sort step.","The numbers are an example. Yours will differ, but the pattern is the same."]},
{title:"Fix an N+1",code:R`// N+1: 1 query for jobs, then 1 for each job
const jobs = await Job.findAll({ limit: 50 });
for (const j of jobs) j.company = await Company.findByPk(j.company_id);

// one query with a join
const withJoin = await Job.findAll({ limit: 50, include: Company });

// or two queries
const ids = [...new Set(jobs.map(j => j.company_id))];
const { rows } = await pool.query(
  "SELECT * FROM companies WHERE id = ANY($1)", [ids]);
const byId = new Map(rows.map(c => [c.id, c]));`,
explain:["The first version makes 51 trips to the database. Each may be fast, but the waiting adds up.","`include` lets Sequelize write the join for you, so there is one trip.","The last version collects the ids and loads all companies at once. `ANY($1)` accepts an array.","To spot this, turn on query logging and look for the same query repeated with different ids."]}],
trap:"`EXPLAIN ANALYZE` really runs the statement. For UPDATE or DELETE, wrap it in `BEGIN; ... ROLLBACK;`.",
tryit:"An API got slow this week. Describe your steps from the first check to the fix.",
qa:[["How do you find the slowest queries?","The `pg_stat_statements` extension shows total and average time per query. Start with the highest total time."],
["What does keyset pagination give up?","You can't jump straight to page 50. It suits next/previous and infinite scroll."],
["Why use a connection pool?","Opening a connection is costly and Postgres allows a limited number. A pool reuses them. PgBouncer helps with many app instances."]]},

"sql-window": {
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
detail:["Read `OVER (...)` as \"looking at these other rows\". `PARTITION BY` says which rows belong together and `ORDER BY` says in what order. The function gets its answer from that group, and your row stays in the result.","CTEs help you think in steps: first rank, then filter, then join. Since PostgreSQL 12, a simple CTE that is used once is usually merged into the main query, so it costs nothing extra."],
explain:["`PARTITION BY candidate_id` starts the numbering again for each candidate.","`ORDER BY scheduled_at DESC` gives the newest interview number 1.","The outer query keeps only number 1, so there is one row per candidate with all its columns.","In the second query, `DENSE_RANK` gives equal salaries the same number, so rank 2 is truly the second highest value. `DISTINCT` removes repeats."],
examples:[
{title:"Top 3 in each department",code:R`SELECT * FROM (
  SELECT d.name AS dept, e.name, e.salary,
         DENSE_RANK() OVER (
           PARTITION BY e.dept_id ORDER BY e.salary DESC) AS r
  FROM employees e
  JOIN departments d ON d.id = e.dept_id
) t
WHERE r <= 3
ORDER BY dept, r;`,
explain:["The inner query ranks people inside each department. The outer one keeps ranks 1 to 3.","With `DENSE_RANK`, ties share a place, so a department can return more than 3 people. This is LeetCode 185.","For exactly 3 rows per department, use `ROW_NUMBER`. Ask the interviewer which one they mean."]},
{title:"Running total and change from last month",code:R`SELECT month, revenue,
  SUM(revenue) OVER (ORDER BY month) AS total_so_far,
  revenue - LAG(revenue) OVER (ORDER BY month) AS change,
  ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS percent
FROM monthly;
-- Jan | 100 | 100 | NULL | 25.0
-- Feb | 120 | 220 |   20 | 30.0
-- Mar | 180 | 400 |   60 | 45.0`,
explain:["`SUM` with `ORDER BY` adds everything up to the current row, which gives a running total.","`LAG` reads the row before. January has none, so the change is NULL.","`OVER ()` with nothing inside means all rows, so it gives the grand total for the percentage.","Writing `100.0` avoids whole number division, which would drop the decimals."]},
{title:"Recursive CTE: everyone under a manager",code:R`WITH RECURSIVE team AS (
  SELECT id, name, 1 AS level
  FROM employees WHERE id = 1
  UNION ALL
  SELECT e.id, e.name, t.level + 1
  FROM employees e
  JOIN team t ON e.manager_id = t.id
)
SELECT * FROM team ORDER BY level;`,
explain:["The part before `UNION ALL` is the start: the manager with id 1.","The part after it runs again and again. Each round finds people who report to someone found in the round before.","It stops when a round finds nobody new.","If the data has a loop (A manages B and B manages A), it never ends. Add `WHERE t.level < 20` as a safety limit."]}],
trap:"You can't write `WHERE rn = 1` in the same SELECT, because window functions run after WHERE. Wrap it in a CTE or subquery.",
tryit:"Get the top 3 highest paid employees in each department.",
qa:[["RANK versus DENSE_RANK?","After a tie, RANK leaves a gap (1,1,3) and DENSE_RANK doesn't (1,1,2)."],
["How do you make a running total?","`SUM(amount) OVER (ORDER BY created_at, id)`."],
["What is a recursive CTE for?","Tree data, such as a manager hierarchy or nested comments."]]},

"schema-design": {
idea:"A good schema makes wrong data impossible. Store each fact once, and let the database enforce the rules.",
detail:["Normalisation sounds academic but the idea is simple: don't repeat facts. If the company name is stored on every job, renaming the company means changing thousands of rows, and missing one leaves two names. Store it once and point to it.","App code has bugs, scripts skip validation and two requests can arrive together. Constraints work in all of these cases. Start normalised, and copy data (denormalise) only when you have measured a slow read."],
points:["One to many: a foreign key on the \"many\" side. Many to many: a third table.","`NOT NULL`, `UNIQUE`, `CHECK` and `REFERENCES` are your safety net.","Use `timestamptz` for times and `numeric` for money. Never use floats for money.","Decide what happens on delete: `CASCADE`, `RESTRICT` or `SET NULL`."],
code:R`CREATE TABLE companies (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES companies ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  salary_min numeric(12, 2),
  salary_max numeric(12, 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (salary_max >= salary_min)
);
CREATE INDEX ON jobs (company_id);`,
explain:["`GENERATED ALWAYS AS IDENTITY` is the modern way to number rows, replacing `serial`.","`REFERENCES` means a job can't point to a company that doesn't exist. `RESTRICT` stops you deleting a company that still has jobs.","The `CHECK` rules block a wrong status or a maximum below the minimum, whichever app is writing. If either salary is NULL, that check passes.","PostgreSQL doesn't index `company_id` by itself, so we add it."],
examples:[
{title:"Many to many, with a rule",code:R`CREATE TABLE applications (
  job_id bigint NOT NULL REFERENCES jobs ON DELETE CASCADE,
  candidate_id bigint NOT NULL REFERENCES candidates ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'applied',
  applied_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_id, candidate_id)
);
CREATE INDEX ON applications (candidate_id);

-- only one primary phone per candidate
CREATE UNIQUE INDEX one_primary_phone
  ON phones (candidate_id) WHERE is_primary;`,
explain:["One candidate applies to many jobs and one job has many candidates, so the link gets its own table.","The primary key on both columns means nobody can apply twice, even with a double click.","That key helps when you search by `job_id`. The extra index is for the other direction.","A partial unique index is a neat trick: the rule applies only to rows where `is_primary` is true."]}],
trap:"Storing lists as text, such as `\"js,react,sql\"`. You can't index it well, count it or link it. Use a separate table, or an array or JSONB column if it really is just a label list.",
tryit:"Design the tables for interview scheduling: interviewers, free slots, bookings and feedback. Which constraint stops a double booking?",
qa:[["UUID or bigint as id?","bigint is smaller and faster. UUIDs can be created anywhere and are hard to guess. UUIDv7 is ordered by time, so it is kinder to the index than random ones."],["What is soft delete, and its problem?","You set `deleted_at` and keep the row. Every query must then remember to filter it, and unique rules need a partial index."],["When do you denormalise?","When a measured read is too slow and you can accept keeping two copies in step, such as a stored comment count."]]},

"upsert-jsonb": {
idea:"An upsert inserts a row, or updates it if it already exists, in one safe step. JSONB stores flexible data that doesn't fit fixed columns.",
detail:["\"Check if it exists, then insert\" in app code fails when two requests run together: both see nothing and both insert. `ON CONFLICT` leaves the decision to the database, using a unique constraint.","JSONB is good for settings, data from other systems and fields that differ per row. It is a poor choice for things you often filter, join or must keep correct. A common mix is normal columns for the important fields and one JSONB column for the rest."],
points:["`ON CONFLICT` needs a unique constraint or unique index on those columns.","`excluded` is the row you tried to insert.","`->` returns JSON. `->>` returns text. `@>` asks if it contains something.","`RETURNING` gives back the saved row, so you don't need another SELECT."],
code:R`-- count one view per page and day
INSERT INTO page_views (page, day, views)
VALUES ('/jobs', CURRENT_DATE, 1)
ON CONFLICT (page, day)
DO UPDATE SET views = page_views.views + 1
RETURNING views;

-- save it, or do nothing if it was handled before
INSERT INTO handled_events (event_id) VALUES ($1)
ON CONFLICT DO NOTHING
RETURNING event_id;`,
explain:["The first view of the day inserts a row with 1. Later views find the conflict on `(page, day)` and add 1.","`page_views.views` is the value already in the table. A hundred requests at once still give the right count.","The second query suits Kafka consumers. If a row comes back, the event is new. If not, it was handled before.","With `DO NOTHING`, `RETURNING` gives no row on a conflict."],
examples:[
{title:"Query and change JSONB",code:R`CREATE TABLE products (
  id bigint PRIMARY KEY, name text NOT NULL,
  attrs jsonb NOT NULL DEFAULT '{}');
INSERT INTO products VALUES
  (1, 'Phone', '{"color": "black", "ram": 8, "tags": ["5g", "sale"]}'),
  (2, 'Shirt', '{"color": "blue", "size": "M"}');

SELECT name FROM products WHERE attrs @> '{"color": "black"}';  -- Phone
SELECT name FROM products WHERE (attrs->>'ram')::int >= 8;      -- Phone
SELECT name FROM products WHERE attrs->'tags' ? '5g';           -- Phone

UPDATE products SET attrs = attrs || '{"size": "L"}' WHERE id = 2;
CREATE INDEX ON products USING gin (attrs);`,
explain:["A phone and a shirt have different details, so a column for each would be mostly empty.","`@>` checks if the JSON contains this piece. The GIN index makes this fast.","`->>` gives text, so we convert it with `::int` before comparing numbers. The GIN index doesn't help here.","`||` merges the two objects, and the right side wins. It works on the top level only. Use `jsonb_set` for nested values."]},
{title:"Return nested JSON in one query",code:R`SELECT j.id, j.title,
  COALESCE(
    jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name)
              ORDER BY a.id)
      FILTER (WHERE a.id IS NOT NULL),
    '[]') AS applicants
FROM jobs j
LEFT JOIN applicants a ON a.job_id = j.id
GROUP BY j.id;`,
explain:["`jsonb_build_object` makes one object per applicant, and `jsonb_agg` collects them into an array.","A job without applicants would give an array holding one object full of nulls. `FILTER` removes it and `COALESCE` turns the empty result into `[]`.","The API gets jobs with their applicants in one query, already in the shape the frontend needs.","`GROUP BY j.id` is enough because `id` is the primary key, so PostgreSQL knows the title too."]}],
trap:"Putting everything in one JSONB column to avoid migrations. You lose types, foreign keys and good statistics, and spelling mistakes in keys go unnoticed.",
tryit:"Write an upsert that saves a user's settings and changes `updated_at` only when something is actually different. Hint: `WHERE ... IS DISTINCT FROM`.",
qa:[["`json` or `jsonb`?","Almost always `jsonb`: it is stored ready to use and can be indexed. `json` keeps the original text, including spaces and key order."],["Does ON CONFLICT leave gaps in ids?","Yes. The next number is taken before the conflict is found. Gaps are normal, so don't rely on ids being continuous."],["Is PostgreSQL enough, or do you need MongoDB?","For most apps PostgreSQL with JSONB covers both needs and gives you joins and transactions. Choose by how you read the data and what the team knows."]]},

"migrations": {
idea:"A migration is a small script that changes the database structure. On a live system the challenge is doing it without stopping users.",
detail:["During a deployment, old and new code run at the same time for a while. So the database must work with both. The answer is expand and contract: first add the new thing, then move the code and data, and remove the old thing in a later release.","Many `ALTER TABLE` commands need a strong lock. Even a fast one can cause trouble: it waits behind a long query, and every new query waits behind it. A short `lock_timeout` makes it give up quickly so that you can try again."],
points:["Keep migrations in git, run them in order and never edit one that has already run.","Adding a column without a default, or with a constant one, is fast.","Changing a type often rewrites the whole table, so be careful.","Update big tables in small batches, not with a single UPDATE."],
code:R`-- goal: rename users.name to full_name with no downtime

-- release 1: add the new column, code writes both
ALTER TABLE users ADD COLUMN full_name text;

-- fill old rows in batches, repeat until 0 rows
UPDATE users SET full_name = name
WHERE id IN (
  SELECT id FROM users
  WHERE full_name IS NULL AND name IS NOT NULL LIMIT 5000);

-- release 2: code reads and writes only full_name

-- release 3: remove the old one
ALTER TABLE users DROP COLUMN name;`,
explain:["A direct `RENAME` is instant for the database, but old code that still asks for `name` would fail at once.","In release 1, new rows get both values while the batches fill the old ones. Each batch is short, so locks don't last.","Release 2 stops using `name`. If something goes wrong, you can go back, because the column is still there.","Release 3 comes days later, when you are sure nothing reads it."],
examples:[
{title:"Add rules without long locks",code:R`SET lock_timeout = '3s';

-- check new rows now, old rows later
ALTER TABLE jobs ADD CONSTRAINT jobs_company_fk
  FOREIGN KEY (company_id) REFERENCES companies NOT VALID;
ALTER TABLE jobs VALIDATE CONSTRAINT jobs_company_fk;

-- NOT NULL in two steps
ALTER TABLE jobs ADD CONSTRAINT title_set
  CHECK (title IS NOT NULL) NOT VALID;
ALTER TABLE jobs VALIDATE CONSTRAINT title_set;
ALTER TABLE jobs ALTER COLUMN title SET NOT NULL;
ALTER TABLE jobs DROP CONSTRAINT title_set;`,
explain:["`lock_timeout` stops the command if it can't get its lock in 3 seconds, so it doesn't block everyone else.","`NOT VALID` skips checking old rows, so the strong lock is very short. New rows are checked from now on.","`VALIDATE` then checks the old rows with a weaker lock, and reads and writes continue. Run each step as its own transaction.","For `NOT NULL`, PostgreSQL sees that the check already proves it and skips the full scan."]}],
trap:"Running `CREATE INDEX` without `CONCURRENTLY` on a large live table. All writes wait until it is finished, which can be many minutes.",
tryit:"You need to split `address` into `city` and `pincode` on a table with 50 million rows. Write the steps in order.",
qa:[["What if CREATE INDEX CONCURRENTLY fails?","It leaves an invalid index behind. Drop it and try again."],["Should every migration have a rollback?","It is good for simple changes. Dropped data can't come back, so take a backup and prefer small steps that can be fixed with a new migration."],["Who runs migrations in production?","Usually one step in the deployment pipeline, before the new code starts. Not every app instance at startup, unless a lock makes sure that only one runs."]]},

"subqueries-views": {
idea:"A subquery is a query inside another. Views give a query a name. A materialised view also stores the result.",
detail:["Subqueries come in two kinds. A plain one runs once and gives a value or a list. A correlated one uses a column from the outer row, so it can run once per row. That can be slow, although PostgreSQL often turns `EXISTS` into an efficient join.","`LATERAL` lets a subquery in FROM use columns from tables before it. It works like a `for each` loop: for each customer, get their latest three orders. With the right index, this is very fast."],
points:["`EXISTS` stops at the first match. It is good for yes or no questions.","A view stores no data. It always runs its query.","A materialised view is fast to read but old until you refresh it.","`DISTINCT ON (x)` keeps the first row for each `x`. It exists only in PostgreSQL."],
code:R`-- the latest 3 orders for each customer
SELECT c.name, o.id, o.total
FROM customers c
CROSS JOIN LATERAL (
  SELECT id, total FROM orders
  WHERE customer_id = c.id
  ORDER BY created_at DESC LIMIT 3
) o;

-- only the latest one
SELECT DISTINCT ON (customer_id) customer_id, id, total
FROM orders
ORDER BY customer_id, created_at DESC;`,
explain:["For each customer, the inner query runs with that customer's id and returns up to 3 orders.","An index on `(customer_id, created_at DESC)` makes each run read only 3 rows.","`CROSS JOIN` drops customers without orders. Use `LEFT JOIN LATERAL (...) o ON true` to keep them.","`DISTINCT ON` keeps the first row per customer. The `ORDER BY` must start with the same column, and the rest decides which row is first."],
examples:[
{title:"Materialised view for a dashboard",code:R`CREATE MATERIALIZED VIEW job_stats AS
SELECT j.company_id, COUNT(DISTINCT j.id) AS jobs,
       COUNT(a.candidate_id) AS applications
FROM jobs j
LEFT JOIN applications a ON a.job_id = j.id
GROUP BY j.company_id;

CREATE UNIQUE INDEX ON job_stats (company_id);

-- every 10 minutes from a scheduled job
REFRESH MATERIALIZED VIEW CONCURRENTLY job_stats;

SELECT * FROM job_stats WHERE company_id = 5;`,
explain:["The heavy query runs once and its result is saved like a table. The dashboard then reads one row.","`COUNT(DISTINCT j.id)` is needed, because the join repeats a job for each application.","`CONCURRENTLY` lets people read the old numbers during a refresh. It requires the unique index.","The numbers can be 10 minutes old. Say so on the dashboard."]},
{title:"Above the average of the group",code:R`-- correlated subquery
SELECT e.name, e.salary FROM employees e
WHERE e.salary > (
  SELECT AVG(salary) FROM employees x
  WHERE x.dept_id = e.dept_id);

-- the same with a window function
SELECT name, salary FROM (
  SELECT name, salary, AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg
  FROM employees) t
WHERE salary > dept_avg;`,
explain:["In the first version, the inner query uses `e.dept_id` from the outer row, so it calculates the average again for each employee.","The second reads the table once and adds the department average to each row.","Both give the same answer. On a large table the second is usually much faster, and naming both in an interview is a good sign."]}],
trap:"Views built on views built on views. Each looks simple, but the final query joins ten tables and nobody can see why it is slow. Keep it to one level.",
tryit:"Find customers who ordered in January but not in February. Write it with `EXISTS` and `NOT EXISTS`, then with `EXCEPT`.",
qa:[["Is a join always faster than a subquery?","No. The planner often makes the same plan for both. Write the clearer one and check with `EXPLAIN`."],["Why use a view at all?","To give a complex query one shared name, and to let some users see only certain columns or rows."],["Materialised view or Redis?","A materialised view stays in the database and can be queried with SQL. Redis is faster for single keys and can expire each one separately."]]},
};
