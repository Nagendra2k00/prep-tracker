import { query } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { items } from "@/lib/items";

const isDate = v => v === null || (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)));

export async function PUT(req) {
  try {
    const user = await getUser();
    if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });
    const b = await req.json().catch(() => null);
    if (!b || !Object.hasOwn(items, b.id) || typeof b.done !== "boolean" || !isDate(b.doneOn) ||
        !isDate(b.redoOn))
      return Response.json({ error: "Those details aren't valid." }, { status: 400 });
    await query(
      `INSERT INTO prep_tracker.progress (user_id, item_id, done, done_on, redo_on)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, item_id) DO UPDATE SET done = excluded.done, done_on = excluded.done_on,
         redo_on = excluded.redo_on, updated_at = now()`,
      [user.id, b.id, b.done, b.doneOn, b.redoOn]);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("progress", e.code || "", e.message);
    return Response.json({ error: "That didn't save. Try again." }, { status: 500 });
  }
}
