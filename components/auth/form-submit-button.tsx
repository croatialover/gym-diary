"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

interface FormSubmitButtonProps {
  label: string;
  pendingLabel?: string;
}

export function FormSubmitButton({
  label,
  pendingLabel = "Please wait...",
}: FormSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? pendingLabel : label}
    </Button>
  );
}
