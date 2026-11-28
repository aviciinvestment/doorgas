import type { CurrentUser } from "@/lib/auth";

export function dashboardHref(role: CurrentUser["role"]): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "VENDOR":
      return "/vendor";
    case "DELIVERY":
      return "/delivery";
    default:
      return "/customer";
  }
}

export function findGasHref(user: CurrentUser | null): string {
  if (!user) return "/register/customer";
  return user.role === "CUSTOMER" ? "/customer/vendors" : dashboardHref(user.role);
}

export function createAccountHref(user: CurrentUser | null): string {
  return user ? dashboardHref(user.role) : "/register/customer";
}
