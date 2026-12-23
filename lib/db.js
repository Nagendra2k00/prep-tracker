import pg from "pg";

// Everything sits in its own schema, away from other tables and Supabase's public API.
const SCHEMA = `
SELECT pg_advisory_xact_lock(727001);
CREATE SCHEMA IF NOT EXISTS prep_tracker;
CREATE TABLE IF NOT EXISTS prep_tracker.users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text,
  is_guest boolean NOT NULL DEFAULT false,
  start_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS prep_tracker.progress (
  user_id bigint NOT NULL REFERENCES prep_tracker.users ON DELETE CASCADE,
  item_id text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  done_on date,
  redo_on date,
  note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);
CREATE TABLE IF NOT EXISTS prep_tracker.notes (
  id uuid PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES prep_tracker.users ON DELETE CASCADE,
  lesson_id text NOT NULL,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  color smallint NOT NULL DEFAULT 0,
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notes_user ON prep_tracker.notes (user_id);
-- Notes used to be one text box per lesson. Move any old ones across, once.
INSERT INTO prep_tracker.notes (id, user_id, lesson_id, body, created_at)
  SELECT gen_random_uuid(), user_id, item_id, note, updated_at FROM prep_tracker.progress WHERE note <> '';
UPDATE prep_tracker.progress SET note = '' WHERE note <> '';
CREATE TABLE IF NOT EXISTS prep_tracker.attempts (
  ip text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attempts_ip_at ON prep_tracker.attempts (ip, at);`;

const g = globalThis;
function pool() {
  if (!g.prepPool) {
    const url = (process.env.DATABASE_URL || "").replace(/\s/g, "");
    if (!url) throw new Error("DATABASE_URL is not set");
    g.prepPool = new pg.Pool({
      connectionString: url, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000,
      // Encrypted. Supabase signs with its own CA, so add that CA here to verify it too.
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
    });
    g.prepPool.on("error", e => console.error("Idle database client:", e.message));
  }
  return g.prepPool;
}
async function setup() {
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    await c.query(SCHEMA);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally { c.release(); }
}
export async function query(text, params) {
  g.prepReady ??= setup().catch(e => { g.prepReady = null; throw e; });
  await g.prepReady;
  return (await pool().query(text, params)).rows;
}
