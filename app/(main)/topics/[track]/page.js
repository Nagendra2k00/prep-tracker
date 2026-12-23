import { notFound } from "next/navigation";
import { TRACKS } from "@/lib/items";
import { Track } from "@/components/views";

const has = t => Object.hasOwn(TRACKS, t);
export async function generateMetadata({ params }) {
  const { track } = await params;
  return { title: has(track) ? TRACKS[track] : "Not found" };
}
export default async function Page({ params }) {
  const { track } = await params;
  if (!has(track)) notFound();
  return <Track track={track} />;
}
