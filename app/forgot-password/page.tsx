import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

interface ForgotPasswordPageProps {
  searchParams: Promise<{ email?: string; error?: string; sent?: string }>;
}

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const { email, error, sent } = await searchParams;

  return (
    <ForgotPasswordForm
      email={email ? decodeURIComponent(email) : undefined}
      error={error ? decodeURIComponent(error) : undefined}
      sent={sent === "1"}
    />
  );
}
