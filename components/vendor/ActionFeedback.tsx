import type { ActionResult } from "@/lib/http";

export function ActionFeedback({ state }: { state: ActionResult }) {
  if (!state.message) return null;

  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={[
        "rounded-xl border px-4 py-3 text-sm font-medium",
        state.ok
          ? "border-success/25 bg-success-light text-success-dark"
          : "border-danger/25 bg-danger-light text-danger-dark",
      ].join(" ")}
    >
      {state.message}
    </p>
  );
}
