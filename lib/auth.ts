import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/session-cookie";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const BCRYPT_ROUNDS = 12;

export type CurrentUser = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  role: Role;
  customerProfileId: string | null;
  vendorProfileId: string | null;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  await prisma.session.create({
    data: { userId, tokenHash, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    expires: expiresAt,
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { userId: true, expiresAt: true },
  });

  if (!session || session.expiresAt.getTime() <= Date.now()) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, phone: true, role: true },
  });

  if (!user) return null;

  const [customerProfile, vendorProfile] = await Promise.all([
    prisma.customerProfile.findFirst({
      where: { userId: user.id },
      select: { id: true },
    }),
    prisma.vendorProfile.findFirst({
      where: { userId: user.id },
      select: { id: true },
    }),
  ]);

  return {
    id: user.id,
    email: user.email,
    name: user.name ?? null,
    phone: user.phone ?? null,
    role: user.role,
    customerProfileId: customerProfile?.id ?? null,
    vendorProfileId: vendorProfile?.id ?? null,
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }

  cookieStore.delete(SESSION_COOKIE);
}

export async function assertSameOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const fetchSite = requestHeaders.get("sec-fetch-site");

  if (fetchSite && fetchSite !== "same-origin") {
    throw new Error("FORBIDDEN");
  }

  const origin = requestHeaders.get("origin");
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"))
    ?.split(",")[0]
    ?.trim();

  if (!origin || !host) {
    throw new Error("FORBIDDEN");
  }

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new Error("FORBIDDEN");
  }

  if (originUrl.host.toLowerCase() !== host.toLowerCase()) {
    throw new Error("FORBIDDEN");
  }

  if (process.env.NODE_ENV === "production" && originUrl.protocol !== "https:") {
    throw new Error("FORBIDDEN");
  }
}
