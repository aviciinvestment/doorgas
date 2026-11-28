import { createHash } from "node:crypto";

type KycFolder = "vendor-kyc" | "courier-kyc";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const maxDocumentBytes = 5 * 1024 * 1024;

export async function uploadKycDocument(
  file: File,
  folder: KycFolder,
): Promise<{ url: string; publicId: string }> {
  if (!allowedMimeTypes.has(file.type)) throw new Error("INVALID_DOCUMENT_TYPE");
  if (file.size <= 0 || file.size > maxDocumentBytes) throw new Error("DOCUMENT_TOO_LARGE");

  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !apiKey || !apiSecret) {
    throw new Error("UPLOAD_NOT_CONFIGURED");
  }

  const resource = file.type === "application/pdf" ? "raw" : "image";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  const body = new FormData();
  body.set("api_key", apiKey);
  body.set("timestamp", String(timestamp));
  body.set("folder", folder);
  body.set("signature", signature);
  body.set("file", file, file.name);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/${resource}/upload`,
    { method: "POST", body },
  );
  if (!response.ok) {
    throw new Error("UPLOAD_FAILED");
  }

  const payload: unknown = await response.json();
  if (typeof payload !== "object" || payload === null) {
    throw new Error("UPLOAD_FAILED");
  }

  const result = payload as { secure_url?: unknown; public_id?: unknown };
  if (
    typeof result.secure_url !== "string" ||
    !result.secure_url ||
    typeof result.public_id !== "string" ||
    !result.public_id
  ) {
    throw new Error("UPLOAD_FAILED");
  }

  return { url: result.secure_url, publicId: result.public_id };
}
