"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import Messages from "./Messages";

export default function SimpleForm({
  action,
  submitLabel,
  pendingLabel,
  children,
  className,
  buttonClass = "btn btn-primary",
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  submitLabel: string;
  pendingLabel?: string;
  children: React.ReactNode;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className ?? "space-y-4"}>
      {children}
      <Messages state={state} />
      <button className={buttonClass} disabled={pending}>{pending ? pendingLabel ?? "Working…" : submitLabel}</button>
    </form>
  );
}
