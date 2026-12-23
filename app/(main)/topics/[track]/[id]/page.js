import { notFound } from "next/navigation";
import { items } from "@/lib/items";
import { lessonText } from "@/lib/lessons";
import { Lesson } from "@/components/views";

const find = async params => {
  const { track, id } = await params;
  return Object.hasOwn(items, id) && items[id].track === track && track !== "dsa" ? items[id] : null;
};
export async function generateMetadata({ params }) {
  return { title: (await find(params))?.title || "Not found" };
}
export default async function Page({ params }) {
  const lesson = await find(params);
  if (!lesson) notFound();
  return <Lesson key={lesson.id} id={lesson.id} text={lessonText[lesson.id]} />;
}
