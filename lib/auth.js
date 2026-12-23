import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { query } from "./db";

const COOKIE = "prep_session";
const key = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short");
  return new TextEncoder().encode(s);
};
export async function startSession(userId, days) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId)).setIssuedAt().setExpirationTime(days + "d").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: days * 86400,
    secure: process.env.NODE_ENV === "production",
  });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

export async function getUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let id;
  try { id = (await jwtVerify(token, key(), { algorithms: ["HS256"] })).payload.sub; }
  catch { return null; }
  const [u] = await query(
    `SELECT id, username, is_guest AS guest, start_date::text AS start
     FROM prep_tracker.users WHERE id = $1`, [id]);
  return u || null;
}
