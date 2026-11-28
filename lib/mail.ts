import nodemailer from "nodemailer";

type SendOtpEmailInput = {
  email: string;
  code: string;
  name?: string;
  purpose: "verify-email";
};

type SendPasswordResetEmailInput = {
  email: string;
  resetUrl: string;
  name?: string;
};

export function assertSmtpConfigured(): void {
  const host = process.env.SMTP_HOST?.trim();
  const portValue = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.MAIL_FROM?.trim();

  if (!host || !portValue || !user?.trim() || !pass?.trim() || !from) {
    throw new Error("SMTP_NOT_CONFIGURED");
  }

  const port = Number(portValue);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("SMTP_NOT_CONFIGURED");
  }
}

function createTransport(): nodemailer.Transporter {
  assertSmtpConfigured();

  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT!.trim());

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASS! },
  });
}

function mailFrom(): string {
  const from = process.env.MAIL_FROM?.trim();
  if (!from) throw new Error("SMTP_NOT_CONFIGURED");
  return from;
}

export async function sendOtpEmail(input: SendOtpEmailInput): Promise<void> {
  try {
    await createTransport().sendMail({
      from: mailFrom(),
      to: input.email,
      subject: "DoorGas email verification code",
      text: `Hello${input.name ? ` ${input.name}` : ""},\n\nYour DoorGas ${input.purpose.replace("-", " ")} code is ${input.code}.\n\nIf you did not request this code, you can ignore this message.\n`,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SMTP_NOT_CONFIGURED") throw error;
    throw new Error("EMAIL_SEND_FAILED");
  }
}

export async function sendPasswordResetEmail(input: SendPasswordResetEmailInput): Promise<void> {
  try {
    await createTransport().sendMail({
      from: mailFrom(),
      to: input.email,
      subject: "Reset your DoorGas password",
      text: `Hello${input.name ? ` ${input.name}` : ""},\n\nUse this link to reset your DoorGas password: ${input.resetUrl}\n\nThe link expires in 1 hour. If you did not request it, you can ignore this message.\n`,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SMTP_NOT_CONFIGURED") throw error;
    throw new Error("EMAIL_SEND_FAILED");
  }
}
