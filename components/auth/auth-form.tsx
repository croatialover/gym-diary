import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { signIn, signUp } from "@/app/actions/auth";
import { FormSubmitButton } from "@/components/auth/form-submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthFormProps {
  mode: "login" | "signup";
  error?: string;
}

export function AuthForm({ mode, error }: AuthFormProps) {
  const action = mode === "login" ? signIn : signUp;
  const formId = mode === "login" ? "login" : "signup";

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Dumbbell className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">
            {mode === "login" ? "Welcome back" : "Create account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Sign in to your Gym Diary"
              : "Start tracking your performance"}
          </CardDescription>
        </CardHeader>

        <form id={`${formId}-form`} action={action} autoComplete="on">
          <CardContent className="space-y-4">
            {error && (
              <p
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {error.toLowerCase().includes("rate limit")
                  ? "Too many emails sent. Wait a few minutes, then try signing in if you already have an account — or try again later."
                  : error}
              </p>
            )}

            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor={`${formId}-name`}>Name</Label>
                <Input
                  id={`${formId}-name`}
                  name="name"
                  type="text"
                  placeholder="Your name"
                  required
                  autoComplete="name"
                  maxLength={80}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor={`${formId}-email`}>Email</Label>
              <Input
                id={`${formId}-email`}
                name="email"
                type="email"
                inputMode="email"
                placeholder="you@example.com"
                required
                autoComplete={mode === "login" ? "username" : "email"}
                spellCheck={false}
              />
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`${formId}-password`}>Password</Label>
                {mode === "login" && (
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary underline-offset-4 hover:underline"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <Input
                id={`${formId}-password`}
                name="password"
                type="password"
                placeholder="Enter your password"
                required
                minLength={6}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <FormSubmitButton
              label={mode === "login" ? "Sign In" : "Sign Up"}
            />
            <p className="text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <>
                  No account?{" "}
                  <Link
                    href="/signup"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Sign up
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
