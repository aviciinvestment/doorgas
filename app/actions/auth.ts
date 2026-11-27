"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma, type Role } from "@prisma/client";
import { ZodError } from "zod";
import {
  assertSameOrigin,
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { prisma } from "@/lib/db";
import {
  forgotPasswordSchema,
  loginSchema,
  registerCustomerSchema,
  registerVendorSchema,
  resetPasswordSchema,
} from "@/lib/validation";

type AuthState = ActionResult<{ resetToken?: string }>;
type UnknownRecord = Record<string, unknown>;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const RESET_MESSAGE =
  "If an account exists for that email, a password reset token has been generated.";
const INVALID_RESET_MESSAGE = "This reset link is invalid or has expired.";
const MAX_FAILED_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const FORBIDDEN_INPUT_FIELDS = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "usedAt",
  "userId",
  "role",
  "status",
  "password",
  "newPassword",
  "confirmPassword",
  "passwordHash",
  "token",
  "tokenHash",
  "resetToken",
]);

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function toRecord(value: unknown): UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as UnknownRecord;
}

function formToRecord(formData: FormData): UnknownRecord {
  return Object.fromEntries(formData.entries());
}

function readString(record: UnknownRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") return value;
  }
  return undefined;
}

function zodFieldErrors(error: ZodError): FieldErrors {
  const flattened = error.flatten().fieldErrors;
  const result: FieldErrors = {};

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }

  return result;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function sameOrigin(): Promise<boolean> {
  try {
    await assertSameOrigin();
    return true;
  } catch {
    return false;
  }
}

function clientIp(requestHeaders: Headers): string {
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || requestHeaders.get("x-real-ip")?.trim() || "unknown";
}

function mismatchError(formData: FormData, password: string): FieldErrors | null {
  const confirmation = formData.get("confirmPassword");
  if (typeof confirmation === "string" && confirmation !== password) {
    return { confirmPassword: ["Passwords do not match."] };
  }
  return null;
}

function loginAttemptFields() {
  const fields = new Set<string>(Object.values(Prisma.LoginAttemptScalarFieldEnum));
  return {
    ipField: fields.has("ip") ? "ip" : "ipAddress",
    successField: fields.has("successful") ? "successful" : "success",
  };
}

function loginAttemptWhere(email: string, ip: string, since: Date, success: boolean) {
  const { ipField, successField } = loginAttemptFields();
  return {
    email,
    createdAt: { gte: since },
    [ipField]: ip,
    [successField]: success,
  } as unknown as Prisma.LoginAttemptWhereInput;
}

function loginAttemptData(email: string, ip: string, success: boolean) {
  const { ipField, successField } = loginAttemptFields();
  return {
    email,
    [ipField]: ip,
    [successField]: success,
  } as unknown as Prisma.LoginAttemptUncheckedCreateInput;
}

function rolePath(role: Role): string | null {
  switch (role) {
    case "CUSTOMER":
      return "/customer";
    case "VENDOR":
      return "/vendor";
    case "ADMIN":
      return "/admin";
    case "DELIVERY":
      return "/delivery";
    default:
      return null;
  }
}

function buildScalarData(
  scalarFields: Record<string, string>,
  values: UnknownRecord,
  explicit: UnknownRecord,
): Record<string, unknown> {
  const allowed = new Set(Object.values(scalarFields));
  const data: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(values)) {
    if (!allowed.has(key) || FORBIDDEN_INPUT_FIELDS.has(key)) continue;
    if (value === undefined || value === null || value === "") continue;
    data[key] = value;
  }

  for (const [key, value] of Object.entries(explicit)) {
    if (value === undefined || value === null) continue;
    data[key] = value;
  }

  return data;
}

async function createAccount(input: {
  values: UnknownRecord;
  email: string;
  password: string;
  role: Role;
  name?: string;
  phone?: string;
  businessName?: string;
}): Promise<{ id: string; role: Role }> {
  const passwordHash = await hashPassword(input.password);

  return prisma.$transaction(async (tx) => {
    const explicitUserData: UnknownRecord = {
      email: input.email,
      passwordHash,
      role: input.role,
    };
    if (input.name) explicitUserData.name = input.name;
    if (input.phone) explicitUserData.phone = input.phone;

    const userData = buildScalarData(
      Prisma.UserScalarFieldEnum,
      input.values,
      explicitUserData,
    ) as unknown as Prisma.UserUncheckedCreateInput;

    const user = await tx.user.create({
      data: userData,
      select: { id: true, role: true },
    });

    if (input.role === "VENDOR") {
      const vendorData = buildScalarData(
        Prisma.VendorProfileScalarFieldEnum,
        input.values,
        {
          userId: user.id,
          status: "PENDING",
          businessName: input.businessName,
        },
      ) as unknown as Prisma.VendorProfileUncheckedCreateInput;

      await tx.vendorProfile.create({ data: vendorData });
    } else {
      await tx.customerProfile.create({ data: { userId: user.id } });
    }

    return user;
  });
}

export async function registerCustomer(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = registerCustomerSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  const password = readString(values, "password");
  const name = readString(values, "name", "ownerName")?.trim();
  const phone = readString(values, "phone", "phoneNumber")?.trim();

  if (!email || !password) {
    return actionError("Please correct the highlighted fields.", {
      email: ["A valid email and password are required."],
    });
  }

  const mismatch = mismatchError(formData, password);
  if (mismatch) {
    return actionError("Please correct the highlighted fields.", mismatch);
  }

  let userId: string;
  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }

    const user = await createAccount({
      values,
      email,
      password,
      role: "CUSTOMER",
      name,
      phone,
    });
    userId = user.id;
    await createSession(userId);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }
    return actionError(GENERIC_ERROR);
  }

  redirect("/customer");
}

export async function registerVendor(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = registerVendorSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  const password = readString(values, "password");
  const name = readString(values, "name", "ownerName")?.trim();
  const phone = readString(values, "phone", "phoneNumber")?.trim();
  const businessName = readString(values, "businessName", "business_name")?.trim();

  if (!email || !password || !businessName) {
    return actionError("Please correct the highlighted fields.", {
      businessName: businessName ? [] : ["Business name is required."],
      email: email && password ? [] : ["A valid email and password are required."],
    });
  }

  const mismatch = mismatchError(formData, password);
  if (mismatch) {
    return actionError("Please correct the highlighted fields.", mismatch);
  }

  let userId: string;
  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }

    const user = await createAccount({
      values,
      email,
      password,
      role: "VENDOR",
      name,
      phone,
      businessName,
    });
    userId = user.id;
    await createSession(userId);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }
    return actionError(GENERIC_ERROR);
  }

  redirect("/vendor");
}

export async function login(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = loginSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please enter a valid email and password.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  const password = readString(values, "password");

  if (!email || !password) {
    return actionError("Please enter a valid email and password.", {
      email: ["A valid email and password are required."],
    });
  }

  let destination: string;
  try {
    const requestHeaders = await headers();
    const ip = clientIp(requestHeaders);
    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);

    const failedAttempts = await prisma.loginAttempt.count({
      where: loginAttemptWhere(email, ip, since, false),
    });

    if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
      return actionError("Too many failed attempts. Please try again in 15 minutes.");
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, role: true },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await prisma.loginAttempt.create({
        data: loginAttemptData(email, ip, false),
      });
      return actionError("Invalid email or password.");
    }

    await prisma.loginAttempt.create({
      data: loginAttemptData(email, ip, true),
    });

    const path = rolePath(user.role);
    if (!path) return actionError("This account role cannot sign in.");

    await createSession(user.id);
    destination = path;
  } catch {
    return actionError(GENERIC_ERROR);
  }

  redirect(destination);
}

export async function logout(): Promise<void> {
  await assertSameOrigin();
  await destroySession();
  redirect("/login");
}

export async function requestPasswordReset(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = forgotPasswordSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please enter a valid email address.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  if (!email) {
    return actionError("Please enter a valid email address.", {
      email: ["A valid email address is required."],
    });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (user) {
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.passwordResetToken.create({
          data: { userId: user.id, tokenHash, expiresAt },
        });
      });
    }
  } catch {
    return actionError(GENERIC_ERROR);
  }

  const showDevToken = process.env.NODE_ENV === "development";
  const result = actionSuccess<{ resetToken?: string }>(
    showDevToken ? { resetToken: token } : undefined,
  );

  return { ...result, message: RESET_MESSAGE };
}

export async function resetPassword(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = resetPasswordSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const token = readString(values, "token", "resetToken")?.trim();
  const password = readString(values, "password", "newPassword");

  if (!token || !password) {
    return actionError("Please correct the highlighted fields.", {
      token: token ? [] : ["A valid reset token is required."],
      password: password ? [] : ["A new password is required."],
    });
  }

  const mismatch = mismatchError(formData, password);
  if (mismatch) {
    return actionError("Please correct the highlighted fields.", mismatch);
  }

  let resetRecord: { id: string; userId: string } | null = null;
  try {
    resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash: sha256(token),
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  if (!resetRecord) return actionError(INVALID_RESET_MESSAGE);

  const passwordHash = await hashPassword(password);
  const now = new Date();
  let claimed = false;

  try {
    claimed = await prisma.$transaction(async (tx) => {
      const result = await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (result.count !== 1) return false;

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      });
      await tx.session.deleteMany({ where: { userId: resetRecord.userId } });

      return true;
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  if (!claimed) return actionError(INVALID_RESET_MESSAGE);

  redirect("/login?reset=success");
}
