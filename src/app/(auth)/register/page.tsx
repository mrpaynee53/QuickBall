import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Kayıt ol" };

// Rendered per request so the invite-code requirement follows the current environment.
export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const requireInvite = Boolean(process.env.REGISTRATION_INVITE_CODE?.trim());
  return <AuthForm mode="register" requireInvite={requireInvite} />;
}
