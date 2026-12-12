import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Giriş yap" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
