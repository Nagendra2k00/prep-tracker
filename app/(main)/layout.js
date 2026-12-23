import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { todayIn } from "@/lib/items";
import Shell from "@/components/Shell";

export default async function MainLayout({ children }) {
  const user = await getUser();
  if (!user) redirect("/login");
  const [rows, notes] = await Promise.all([
    query(`SELECT item_id AS id, done, done_on::text AS "doneOn", redo_on::text AS "redoOn"
           FROM prep_tracker.progress WHERE user_id = $1`, [user.id]),
    query(`SELECT id, lesson_id AS lesson, title, body, color, pinned, created_at AS created
           FROM prep_tracker.notes WHERE user_id = $1`, [user.id]),
  ]);
  return (
    <Shell name={user.guest ? "Guest" : user.username} guest={user.guest} start={user.start}
      serverToday={todayIn("Asia/Kolkata")} saved={Object.fromEntries(rows.map(r => [r.id, r]))}
      savedNotes={notes.map(n => ({ ...n, created: n.created.toISOString() }))}>
      {children}
    </Shell>
  );
}
