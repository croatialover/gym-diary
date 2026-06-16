import { redirect } from "next/navigation";
import { VerifyEmailCard } from "@/components/auth/verify-email-card";
import { createClient } from "@/utils/supabase/server";

interface VerifyEmailPageProps {
  searchParams: Promise<{ email?: string; error?: string; resent?: string }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const { email, error, resent } = await searchParams;

  if (!email) {
    redirect("/signup");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Already signed in → dashboard (Supabase is source of truth for auth)
  if (user) {
    redirect("/dashboard");
  }

  return (
    <VerifyEmailCard
      email={decodeURIComponent(email)}
      error={error ? decodeURIComponent(error) : undefined}
      resent={resent === "1"}
    />
  );
}
