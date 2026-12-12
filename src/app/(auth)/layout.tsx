import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/dashboard");
  return <main className="auth-page">{children}</main>;
}
