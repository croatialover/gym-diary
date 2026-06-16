import Link from "next/link";
import { Mail, RefreshCw } from "lucide-react";
import { resendVerificationEmail } from "@/app/actions/auth";
import { FormSubmitButton } from "@/components/auth/form-submit-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface VerifyEmailCardProps {
  email: string;
  error?: string;
  resent?: boolean;
}

export function VerifyEmailCard({ email, error, resent }: VerifyEmailCardProps) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Mail className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Check your email</CardTitle>
          <CardDescription>
            We sent a verification link to{" "}
            <span className="font-medium text-foreground">{email}</span>. Click
            it to activate your account — you&apos;ll be signed in automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">What happens next?</p>
            <ol className="mt-2 list-inside list-decimal space-y-1">
              <li>Open the email from Gym Diary</li>
              <li>Tap the verification link</li>
              <li>You&apos;ll land on your dashboard, already signed in</li>
            </ol>
          </div>
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error.toLowerCase().includes("rate limit")
                ? "Email rate limit reached — Supabase only allows a few auth emails per hour. Wait ~30–60 minutes, or sign in if you already verified your account."
                : error}
            </p>
          )}
          {resent && (
            <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
              Verification email resent. Check your inbox (and spam folder).
            </p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <form action={resendVerificationEmail} className="w-full">
            <input type="hidden" name="email" value={email} />
            <FormSubmitButton
              label="Resend verification email"
              pendingLabel="Sending..."
            />
          </form>
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "ghost" }), "w-full")}
          >
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
