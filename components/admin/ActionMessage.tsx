"use client";

import type { ActionResult } from "@/lib/http";

export interface ActionMessageProps {
  state: ActionResult;
  className?: string;
}

export function ActionMessage({ state, className = "" }: ActionMessageProps) {
  const messages: string[] = [];

  if (state.message) messages.push(state.message);
  for (const errors of Object.values(state.fieldErrors ?? {})) {
    if (errors[0]) messages.push(errors[0]);
  }

  if (messages.length === 0) return null;

  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={[
        "rounded-lg border px-3 py-2 text-sm",
        state.ok
          ? "border-success/30 bg-success-light text-success-dark"
          : "border-danger/30 bg-danger-light text-danger-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {messages[0]}
    </p>
  );
}

export default ActionMessage;
