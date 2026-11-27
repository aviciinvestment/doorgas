import { redirect } from "next/navigation";
import { requireRole, type CurrentUser } from "@/lib/auth";

export async function requireCustomer(): Promise<CurrentUser> {
  try {
    return await requireRole("CUSTOMER");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") redirect("/login");
    if (message === "FORBIDDEN") redirect("/");
    throw error;
  }
}
