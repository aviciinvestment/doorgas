import { Prisma } from "@prisma/client";
import { getCourierKyc, getVendorKyc } from "@/lib/kyc";
import { prisma } from "@/lib/db";

export type KycKind = "vendor" | "courier";
export type KycRecord = Record<string, unknown>;
export type KycDocumentLink = { field: string; label: string; url: string };

type ModelField = { name: string; isList?: boolean };
type ModelInfo = { name: string; fields: ModelField[] };

type KycDelegate = {
  findFirst(args: {
    where: Record<string, unknown>;
    select?: Record<string, boolean>;
    orderBy?: Record<string, unknown>;
  }): Promise<KycRecord | null>;
  findMany(args: {
    where?: Record<string, unknown>;
    select?: Record<string, boolean>;
    orderBy?: Record<string, unknown>;
    take?: number;
  }): Promise<KycRecord[]>;
  findUnique(args: { where: { id: string } }): Promise<KycRecord | null>;
  create(args: { data: Record<string, unknown> }): Promise<KycRecord>;
  update(args: {
    where: { id: string };
    data: Record<string, unknown>;
  }): Promise<KycRecord>;
};

const MODEL_NAMES: Record<KycKind, string> = {
  vendor: "VendorKycSubmission",
  courier: "CourierKycSubmission",
};

const DELEGATE_NAMES: Record<KycKind, string> = {
  vendor: "vendorKycSubmission",
  courier: "courierKycSubmission",
};

const OWNER_FIELD_CANDIDATES = [
  "userId",
  "ownerId",
  "vendorId",
  "personnelId",
  "deliveryPersonnelId",
  "courierId",
];

const FALLBACK_DOCUMENT_FIELDS: Record<KycKind, string[]> = {
  vendor: [
    "cacCertificateUrl",
    "businessRegistrationUrl",
    "utilityBillUrl",
    "proofOfAddressUrl",
    "shopPhotoUrl",
    "storefrontPhotoUrl",
    "taxCertificateUrl",
  ],
  courier: [
    "identityDocumentUrl",
    "idDocumentUrl",
    "driversLicenseUrl",
    "driverLicenseUrl",
    "vehicleRegistrationUrl",
    "passportPhotoUrl",
  ],
};

function modelInfo(kind: KycKind): ModelInfo | null {
  const models = Prisma.dmmf.datamodel.models as unknown as ModelInfo[];
  return models.find((model) => model.name === MODEL_NAMES[kind]) ?? null;
}

export function modelFieldNames(kind: KycKind): string[] {
  const model = modelInfo(kind);
  if (!model) return [];
  return model.fields.filter((field) => !field.isList).map((field) => field.name);
}

export function kycDelegate(kind: KycKind, client: object = prisma): KycDelegate {
  const delegate = (client as Record<string, unknown>)[DELEGATE_NAMES[kind]];
  if (!delegate || typeof delegate !== "object") {
    throw new Error("KYC_MODEL_UNAVAILABLE");
  }
  return delegate as KycDelegate;
}

export function pickModelData(
  kind: KycKind,
  candidate: Record<string, unknown>,
): Record<string, unknown> {
  const allowed = new Set(modelFieldNames(kind));
  const data: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(candidate)) {
    if (value === undefined) continue;
    if (allowed.size > 0 && !allowed.has(key)) continue;
    data[key] = value;
  }

  return data;
}

export async function findKycForUser(
  kind: KycKind,
  userId: string,
  profileId: string,
): Promise<KycRecord | null> {
  const fields = new Set(modelFieldNames(kind));
  const delegate = kycDelegate(kind);

  for (const ownerId of [userId, profileId]) {
    for (const field of OWNER_FIELD_CANDIDATES) {
      if (fields.size > 0 && !fields.has(field)) continue;
      try {
        const record = await delegate.findFirst({ where: { [field]: ownerId } });
        if (record) return record;
      } catch {
        continue;
      }
    }
  }

  return null;
}

export async function submissionForUser(
  kind: KycKind,
  userId: string,
  profileId: string,
): Promise<KycRecord | null> {
  for (const ownerId of [profileId, userId]) {
    try {
      const helperRecord =
        kind === "vendor"
          ? await getVendorKyc(ownerId)
          : await getCourierKyc(ownerId);

      if (helperRecord && typeof helperRecord === "object") {
        const candidate = helperRecord as KycRecord;
        if (typeof candidate.id === "string") return candidate;
      }
    } catch {
      continue;
    }
  }

  return findKycForUser(kind, userId, profileId);
}

export function submissionStatus(record: KycRecord | null): string | null {
  const value = record?.status;
  return typeof value === "string" ? value.toUpperCase() : null;
}

export function submissionNotes(record: KycRecord | null): string | null {
  const value = record?.notes;
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function firstStringValue(record: KycRecord, fields: string[]): string | null {
  for (const field of fields) {
    const value = record[field];
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return null;
}

function nestedUserId(record: KycRecord): string | null {
  const relationNames = ["user", "owner", "vendor", "personnel", "deliveryPersonnel", "courier"];

  for (const name of relationNames) {
    const relation = record[name];
    if (!relation || typeof relation !== "object") continue;
    const userId = (relation as KycRecord).userId;
    if (typeof userId === "string" && userId !== "") return userId;
  }

  return null;
}

export async function ownerUserIdFor(
  kind: KycKind,
  record: KycRecord,
): Promise<string | null> {
  const directUserId =
    firstStringValue(record, ["userId", "ownerId"]) ?? nestedUserId(record);
  if (directUserId) return directUserId;

  const relatedId = firstStringValue(record, [
    "vendorId",
    "personnelId",
    "deliveryPersonnelId",
    "courierId",
  ]);
  if (!relatedId) return null;

  if (kind === "vendor") {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id: relatedId },
      select: { userId: true },
    });
    return vendor?.userId ?? null;
  }

  const personnel = await prisma.deliveryPersonnel.findUnique({
    where: { id: relatedId },
    select: { userId: true },
  });
  return personnel?.userId ?? null;
}

export async function ownerProfileIdFor(
  kind: KycKind,
  record: KycRecord,
): Promise<string | null> {
  const directProfileId = firstStringValue(record, [
    "vendorId",
    "personnelId",
    "deliveryPersonnelId",
    "courierId",
  ]);
  if (directProfileId) return directProfileId;

  const userId =
    firstStringValue(record, ["userId", "ownerId"]) ?? nestedUserId(record);
  if (!userId) return null;

  if (kind === "vendor") {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    return vendor?.id ?? null;
  }

  const personnel = await prisma.deliveryPersonnel.findUnique({
    where: { userId },
    select: { id: true },
  });
  return personnel?.id ?? null;
}

export function documentFields(kind: KycKind): string[] {
  const modelFields = modelFieldNames(kind);
  const fields =
    modelFields.length > 0 ? modelFields : FALLBACK_DOCUMENT_FIELDS[kind];

  return fields.filter((field) => {
    if (/bvn/i.test(field)) return false;
    if (/url$/i.test(field)) return true;
    return /document|certificate|licen[cs]e|bill|photo|registration/i.test(field);
  });
}

function documentLabel(field: string): string {
  return field
    .replace(/(Url|Document|File|PublicId)$/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function documentLinks(
  kind: KycKind,
  record: KycRecord,
): KycDocumentLink[] {
  const links: KycDocumentLink[] = [];

  for (const field of documentFields(kind)) {
    const value = record[field];
    if (typeof value !== "string" || value.trim() === "") continue;

    try {
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") continue;
    } catch {
      continue;
    }

    links.push({ field, label: documentLabel(field), url: value });
  }

  return links;
}

function numericValue(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (value && typeof value === "object" && "toFixed" in value) {
    const candidate = value as { toFixed?: unknown };
    if (typeof candidate.toFixed === "function") {
      const parsed = Number(
        (candidate.toFixed as (digits: number) => string)(6),
      );
      return Number.isFinite(parsed) ? parsed : null;
    }
  }
  return null;
}

export function coordinateValues(record: KycRecord | null): {
  latitude: string;
  longitude: string;
} {
  if (!record) return { latitude: "", longitude: "" };

  const latitude = numericValue(record.latitude ?? record.lat);
  const longitude = numericValue(record.longitude ?? record.lng ?? record.long);

  return {
    latitude: latitude === null ? "" : latitude.toFixed(6),
    longitude: longitude === null ? "" : longitude.toFixed(6),
  };
}

export function coordinatesLabel(record: KycRecord): string | null {
  const { latitude, longitude } = coordinateValues(record);
  if (latitude === "" || longitude === "") return null;
  return `${latitude}, ${longitude}`;
}

export function submittedAtLabel(value: unknown): string {
  if (!(value instanceof Date) && typeof value !== "string" && typeof value !== "number") {
    return "—";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
