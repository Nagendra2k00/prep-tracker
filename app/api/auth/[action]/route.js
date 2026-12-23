import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { startSession, endSession } from "@/lib/auth";
import { addDays, weekday, todayIn } from "@/lib/items";

const fail = (error, status = 400) => Response.json({ error }, { status });
const DUMMY = bcrypt.hashSync("not-a-real-password", 10);

// The plan starts on a Wednesday: today, or the last one.
const startDate = () => {
  const t = todayIn("Asia/Kolkata");
  return addDays(t, -((weekday(t) + 4) % 7));
};
async function tooMany(req) {
  const ip = req.headers.get("x-real-ip") || "local";
  await query("DELETE FROM prep_tracker.attempts WHERE at < now() - interval '1 day'");
  await query("INSERT INTO prep_tracker.attempts (ip) VALUES ($1)", [ip]);
  const [r] = await query(
    `SELECT count(*)::int AS n FROM prep_tracker.attempts
     WHERE ip = $1 AND at > now() - interval '15 minutes'`, [ip]);
  return r.n > 20;
}
export async function POST(req, { params }) {
  const { action } = await params;
  try {
    if (action === "logout") { await endSession(); return Response.json({ ok: true }); }
    if (!["signup", "login", "guest"].includes(action)) return fail("Not found", 404);
    if (await tooMany(req)) return fail("Too many tries. Wait 15 minutes and try again.", 429);

    if (action === "guest") {
      await query("DELETE FROM prep_tracker.users WHERE is_guest AND created_at < now() - interval '1 day'");
      const [u] = await query(
        `INSERT INTO prep_tracker.users (username, is_guest, start_date)
         VALUES ($1, true, $2) RETURNING id`, ["guest-" + crypto.randomUUID(), startDate()]);
      await startSession(u.id, 1);
      return Response.json({ ok: true });
    }
    const body = await req.json().catch(() => ({}));
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (action === "signup") {
      if (!/^[a-z0-9_]{3,20}$/.test(username))
        return fail("Username: 3 to 20 letters, numbers or underscores.");
      if (password.length < 8 || Buffer.byteLength(password) > 72)
        return fail("Password: 8 to 72 characters.");
      const [u] = await query(
        `INSERT INTO prep_tracker.users (username, password_hash, start_date)
         VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING id`,
        [username, await bcrypt.hash(password, 10), startDate()]);
      if (!u) return fail("That username is taken.", 409);
      await startSession(u.id, 30);
      return Response.json({ ok: true });
    }
    const [u] = await query(
      "SELECT id, password_hash FROM prep_tracker.users WHERE username = $1 AND NOT is_guest", [username]);
    // Compare even when the user is missing, so timing doesn't reveal who exists.
    const ok = await bcrypt.compare(password, u?.password_hash || DUMMY);
    if (!u || !ok) return fail("Wrong username or password.", 401);
    await startSession(u.id, 30);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("auth", action, e.code || "", e.message);
    return fail("The server couldn't finish that. Try again in a minute.", 500);
  }
}
