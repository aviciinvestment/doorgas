"use server";

import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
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
import { adminEmail, hasApprovedCourierKyc, hasApprovedVendorKyc } from "@/lib/kyc";
import { assertSmtpConfigured, sendOtpEmail, sendPasswordResetEmail } from "@/lib/mail";
import {
  forgotPasswordSchema,
  loginSchema,
  registerCustomerSchema,
  registerLogisticsSchema,
  registerVendorSchema,
  resetPasswordSchema,
  resendVerificationSchema,
  verifyEmailSchema,
} from "@/lib/validation";

type AuthData = {
  verifyEmailUrl?: string;
};
type AuthState = ActionResult<AuthData>;
type RegisterLogisticsState = ActionResult<object>;
type UnknownRecord = Record<string, unknown>;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const EMAIL_DELIVERY_ERROR = "Email delivery is not configured. Contact the administrator.";
const RESET_MESSAGE =
  "If an account exists for that email, a password reset token has been generated.";
const INVALID_RESET_MESSAGE = "This reset link is invalid or has expired.";
const VERIFICATION_TTL_MS = 10 * 60 * 1000;
const INVALID_CODE_MESSAGE = "That verification code is invalid or has expired.";
const RESEND_MESSAGE = "If that account needs verification, a new code has been sent.";
const MAX_FAILED_ATTEMPTS = 5;
const MAX_REGISTRATION_ATTEMPTS = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const FORBIDDEN_INPUT_FIELDS = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "usedAt",
  "consumedAt",
  "expiresAt",
  "userId",
  "role",
  "status",
  "active",
  "emailVerifiedAt",
  "code",
  "codeHash",
  "password",
  "newPassword",
  "confirmPassword",
  "passwordHash",
  "token",
  "tokenHash",
  "resetToken",
  "verifyEmailUrl",
]);

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hashMatches(value: string, hash: string): boolean {
  const expected = Buffer.from(sha256(value), "hex");
  const actual = Buffer.from(hash, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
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

function isEmailDeliveryError(error: unknown): boolean {
  return (
    error instanceof Error &&
    ["SMTP_NOT_CONFIGURED", "EMAIL_SEND_FAILED", "APP_URL_MISSING"].includes(error.message)
  );
}

function appOrigin(): string {
  const configured = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (!configured) throw new Error("APP_URL_MISSING");

  try {
    const url = new URL(configured);
    if (!url.host || (url.protocol !== "https:" && url.protocol !== "http:")) {
      throw new Error("APP_URL_MISSING");
    }
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new Error("APP_URL_MISSING");
    }
    return url.origin;
  } catch {
    throw new Error("APP_URL_MISSING");
  }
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

async function otpAttemptContext(email: string): Promise<{ ip: string; limited: boolean }> {
  const ip = clientIp(await headers());
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const attempts = await prisma.loginAttempt.count({
    where: loginAttemptWhere(`otp:${email}`, ip, since, false),
  });
  return { ip, limited: attempts >= MAX_FAILED_ATTEMPTS };
}

async function recordOtpAttempt(email: string, ip: string, success: boolean): Promise<void> {
  await prisma.loginAttempt.create({ data: loginAttemptData(`otp:${email}`, ip, success) });
}

async function ipAttemptContext(prefix: string, maxAttempts: number): Promise<{ ip: string; limited: boolean }> {
  const ip = clientIp(await headers());
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const attempts = await prisma.loginAttempt.count({
    where: loginAttemptWhere(`${prefix}:${ip}`, ip, since, false),
  });
  return { ip, limited: attempts >= maxAttempts };
}

async function recordIpAttempt(prefix: string, ip: string): Promise<void> {
  await prisma.loginAttempt.create({
    data: loginAttemptData(`${prefix}:${ip}`, ip, false),
  });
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

type KycLookupUser = {
  id: string;
  role: Role;
  vendorProfile?: { id: string } | null;
  deliveryPersonnel?: { id: string } | null;
};

async function postVerificationPath(user: KycLookupUser): Promise<string> {
  switch (user.role) {
    case "VENDOR":
      return user.vendorProfile && (await hasApprovedVendorKyc(user.vendorProfile.id))
        ? "/vendor"
        : "/kyc";
    case "DELIVERY":
      return user.deliveryPersonnel && (await hasApprovedCourierKyc(user.deliveryPersonnel.id))
        ? "/delivery"
        : "/kyc";
    case "ADMIN":
      return "/admin";
    case "CUSTOMER":
      return "/customer";
    default:
      return "/login";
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
    if (value === undefined) continue;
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
      emailVerifiedAt: null,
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
    } else if (input.role === "DELIVERY") {
      await tx.deliveryPersonnel.create({
        data: {
          userId: user.id,
          active: false,
          vehicleType: null,
          plateNumber: null,
        },
      });
    } else {
      await tx.customerProfile.create({ data: { userId: user.id } });
    }

    return user;
  });
}

async function issueVerificationCode(input: {
  userId: string;
  email: string;
  name?: string;
}): Promise<void> {
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const codeHash = sha256(code);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + VERIFICATION_TTL_MS);

  await prisma.$transaction(async (tx) => {
    await tx.emailVerificationCode.updateMany({
      where: { userId: input.userId, consumedAt: null },
      data: { consumedAt: now },
    });
    await tx.emailVerificationCode.create({
      data: { userId: input.userId, codeHash, expiresAt },
    });
  });

  await sendOtpEmail({
    email: input.email,
    code,
    name: input.name,
    purpose: "verify-email",
  });
}

function verificationRedirect(email: string): never {
  redirect(`/verify-email?email=${encodeURIComponent(email)}&status=sent`);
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

  try {
    const registration = await ipAttemptContext("registration", MAX_REGISTRATION_ATTEMPTS);
    if (registration.limited) {
      return actionError("Too many registration attempts. Please try again in 15 minutes.");
    }
    await recordIpAttempt("registration", registration.ip);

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
    await issueVerificationCode({ userId: user.id, email, name });
  } catch (error) {
    if (isEmailDeliveryError(error)) {
      return actionError(EMAIL_DELIVERY_ERROR);
    }
    if (isUniqueConstraintError(error)) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }
    return actionError(GENERIC_ERROR);
  }

  verificationRedirect(email);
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

  try {
    const registration = await ipAttemptContext("registration", MAX_REGISTRATION_ATTEMPTS);
    if (registration.limited) {
      return actionError("Too many registration attempts. Please try again in 15 minutes.");
    }
    await recordIpAttempt("registration", registration.ip);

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
    await issueVerificationCode({ userId: user.id, email, name });
  } catch (error) {
    if (isEmailDeliveryError(error)) {
      return actionError(EMAIL_DELIVERY_ERROR);
    }
    if (isUniqueConstraintError(error)) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }
    return actionError(GENERIC_ERROR);
  }

  verificationRedirect(email);
}

export async function registerLogistics(
  _prevState: RegisterLogisticsState,
  formData: FormData,
): Promise<RegisterLogisticsState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = registerLogisticsSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  const password = readString(values, "password");
  const name = readString(values, "name", "fullName")?.trim();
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

  try {
    const registration = await ipAttemptContext("registration", MAX_REGISTRATION_ATTEMPTS);
    if (registration.limited) {
      return actionError("Too many registration attempts. Please try again in 15 minutes.");
    }
    await recordIpAttempt("registration", registration.ip);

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
      role: "DELIVERY",
      name,
      phone,
    });
    await issueVerificationCode({ userId: user.id, email, name });
  } catch (error) {
    if (isEmailDeliveryError(error)) {
      return actionError(EMAIL_DELIVERY_ERROR);
    }
    if (isUniqueConstraintError(error)) {
      return actionError("An account with that email already exists.", {
        email: ["An account with that email already exists."],
      });
    }
    return actionError(GENERIC_ERROR);
  }

  verificationRedirect(email);
}

export async function verifyEmailAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = verifyEmailSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Enter the 6-digit code sent to your email.", zodFieldErrors(parsed.error));
  }

  const values = toRecord(parsed.data);
  const email = readString(values, "email")?.trim().toLowerCase();
  const code = readString(values, "code", "otp")?.trim();

  if (!email || !code) {
    return actionError("Enter the 6-digit code sent to your email.", {
      code: ["The verification code is required."],
    });
  }

  const attempt = await otpAttemptContext(email);
  if (attempt.limited) {
    return actionError("Too many verification attempts. Please try again in 15 minutes.");
  }

  let destination: string;

  try {
    const invalid = async (): Promise<AuthState> => {
      await recordOtpAttempt(email, attempt.ip, false);
      return actionError(INVALID_CODE_MESSAGE);
    };

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        role: true,
        vendorProfile: { select: { id: true } },
        deliveryPersonnel: { select: { id: true } },
      },
    });
    if (!user) return invalid();

    const record = await prisma.emailVerificationCode.findFirst({
      where: { userId: user.id, consumedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, codeHash: true, expiresAt: true },
    });
    if (
      !record ||
      record.expiresAt.getTime() <= Date.now() ||
      !hashMatches(code, record.codeHash)
    ) {
      return invalid();
    }

    const now = new Date();
    const claimed = await prisma.$transaction(async (tx) => {
      const claimedCodes = await tx.emailVerificationCode.updateMany({
        where: { id: record.id, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });
      if (claimedCodes.count !== 1) return false;

      await tx.user.updateMany({
        where: { id: user.id, emailVerifiedAt: null },
        data: { emailVerifiedAt: now },
      });
      return true;
    });

    if (!claimed) return invalid();

    destination = await postVerificationPath(user);
    await recordOtpAttempt(email, attempt.ip, true);
    await createSession(user.id);
  } catch {
    return actionError(GENERIC_ERROR);
  }

  redirect(destination);
}

export async function resendVerificationAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!(await sameOrigin())) return actionError(GENERIC_ERROR);

  const parsed = resendVerificationSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Enter a valid email address.", zodFieldErrors(parsed.error));
  }

  const email = readString(toRecord(parsed.data), "email")?.trim().toLowerCase();
  if (!email) {
    return actionError("Enter a valid email address.", {
      email: ["A valid email address is required."],
    });
  }

  const attempt = await otpAttemptContext(email);
  if (attempt.limited) {
    return actionError("Too many verification requests. Please try again in 15 minutes.");
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, emailVerifiedAt: true },
    });

    if (user && !user.emailVerifiedAt) {
      await recordOtpAttempt(email, attempt.ip, false);
      await issueVerificationCode({
        userId: user.id,
        email,
        name: user.name ?? undefined,
      });
    }
  } catch (error) {
    if (isEmailDeliveryError(error)) {
      return actionError(EMAIL_DELIVERY_ERROR);
    }
    return actionError(GENERIC_ERROR);
  }

  return { ...actionSuccess<AuthData>(), message: RESEND_MESSAGE };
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
      select: {
        id: true,
        passwordHash: true,
        role: true,
        emailVerifiedAt: true,
        vendorProfile: { select: { id: true } },
        deliveryPersonnel: { select: { id: true } },
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await prisma.loginAttempt.create({
        data: loginAttemptData(email, ip, false),
      });
      return actionError("Invalid email or password.");
    }

    if (user.role === "ADMIN") {
      const allowedAdminEmail = String((await adminEmail()) ?? "").trim().toLowerCase();
      if (email !== allowedAdminEmail) {
        await prisma.loginAttempt.create({
          data: loginAttemptData(email, ip, false),
        });
        return actionError("Invalid email or password.");
      }
    }

    if (!user.emailVerifiedAt) {
      return {
        ...actionError("Verify your email before signing in."),
        data: { verifyEmailUrl: `/verify-email?email=${encodeURIComponent(email)}` },
      };
    }

    const path = rolePath(user.role);
    if (!path) return actionError("This account role cannot sign in.");

    let needsKyc = false;
    if (user.role === "VENDOR") {
      needsKyc = !user.vendorProfile || !(await hasApprovedVendorKyc(user.vendorProfile.id));
    } else if (user.role === "DELIVERY") {
      needsKyc =
        !user.deliveryPersonnel || !(await hasApprovedCourierKyc(user.deliveryPersonnel.id));
    }

    await prisma.loginAttempt.create({
      data: loginAttemptData(email, ip, true),
    });

    await createSession(user.id);
    destination = needsKyc ? "/kyc" : path;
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

  const resetAttempt = await ipAttemptContext("reset", MAX_FAILED_ATTEMPTS);
  if (resetAttempt.limited) {
    return actionError("Too many password reset requests. Please try again in 15 minutes.");
  }

  try {
    assertSmtpConfigured();
    appOrigin();
  } catch (error) {
    if (isEmailDeliveryError(error)) return actionError(EMAIL_DELIVERY_ERROR);
    return actionError(GENERIC_ERROR);
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);

  try {
    await recordIpAttempt("reset", resetAttempt.ip);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true },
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

      try {
        const origin = appOrigin();
        const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(token)}`;
        await sendPasswordResetEmail({ email, resetUrl, name: user.name ?? undefined });
      } catch (error) {
        try {
          await prisma.passwordResetToken.updateMany({
            where: { tokenHash },
            data: { usedAt: new Date() },
          });
        } catch {}
        if (isEmailDeliveryError(error)) return actionError(EMAIL_DELIVERY_ERROR);
        return actionError(GENERIC_ERROR);
      }
    }
  } catch {
    return actionError(GENERIC_ERROR);
  }

  const result = actionSuccess<AuthData>(undefined);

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
