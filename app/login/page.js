import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Log in" };
export default async function Login() {
  if (await getUser()) redirect("/");
  return <LoginForm />;
}
