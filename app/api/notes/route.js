import { query } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { items } from "@/lib/items";

const fail = (error, status) => Response.json({ error }, { status });
const isId = v => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const isText = (v, max) => typeof v === "string" && v.length <= max && !v.includes("\0");
const isLesson = v => typeof v === "string" && Object.hasOwn(items, v) && items[v].track !== "dsa";

async function handle(req, run) {
  try {
    const user = await getUser();
    if (!user) return fail("Please log in again.", 401);
    const note = await req.json().catch(() => null);
    if (!note || !isId(note.id)) return fail("Those details aren't valid.", 400);
    return await run(user, note);
  } catch (e) {
    console.error("notes", e.code || "", e.message);
    return fail("That didn't save. Try again.", 500);
  }
}
// The browser picks the id, so sending the same note twice never makes a copy.
export const PUT = req => handle(req, async (user, n) => {
  if (!isLesson(n.lesson) || !isText(n.title, 120) || !isText(n.body, 5000) || !(n.title + n.body).trim() ||
      ![0, 1, 2, 3].includes(n.color) || typeof n.pinned !== "boolean")
    return fail("Those details aren't valid.", 400);
  const saved = await query(
    `INSERT INTO prep_tracker.notes AS n (id, user_id, lesson_id, title, body, color, pinned)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET title = excluded.title, body = excluded.body,
       color = excluded.color, pinned = excluded.pinned, updated_at = now()
     WHERE n.user_id = excluded.user_id RETURNING id`,
    [n.id, user.id, n.lesson, n.title, n.body, n.color, n.pinned]);
  return saved.length ? Response.json({ ok: true }) : fail("Note not found.", 404);
});
export const DELETE = req => handle(req, async (user, n) => {
  await query("DELETE FROM prep_tracker.notes WHERE id = $1 AND user_id = $2", [n.id, user.id]);
  return Response.json({ ok: true });
});
