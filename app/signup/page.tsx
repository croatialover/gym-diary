import { AuthForm } from "@/components/auth/auth-form";

interface SignupPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { error } = await searchParams;

  return (
    <AuthForm
      mode="signup"
      error={error ? decodeURIComponent(error) : undefined}
    />
  );
}
