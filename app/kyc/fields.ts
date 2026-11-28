export const VENDOR_DOCUMENT_FIELDS = [
  "cacDocument",
  "landCertificate",
] as const;

export const COURIER_DOCUMENT_FIELDS = [
  "idDocument",
  "proofOfAddress",
  "vehicleRegistration",
] as const;

const DOCUMENT_ALIASES: Record<string, string[]> = {
  cacDocument: [
    "cacCertificate",
    "businessRegistration",
    "businessRegistrationCertificate",
    "registrationCertificate",
    "cacDocument",
  ],
  landCertificate: [
    "landCertificate",
    "landTitle",
    "propertyDocument",
    "shopPhoto",
  ],
  idDocument: [
    "identityDocument",
    "identityCard",
    "idCard",
    "nationalId",
    "votersCard",
  ],
  proofOfAddress: ["utilityBill", "addressProof", "utilityStatement"],
  vehicleRegistration: [
    "vehicleRegistrationCertificate",
    "vehicleDocument",
    "vehiclePapers",
  ],
};

export const VENDOR_TEXT_ALIASES: Record<string, string[]> = {
  locationDescription: ["address", "businessAddress", "businessLocation"],
  details: ["additionalDetails", "notesFromApplicant"],
};

export const COURIER_TEXT_ALIASES: Record<string, string[]> = {
  plateNumber: ["vehiclePlateNumber", "plateNo", "registrationPlate"],
  locationDescription: ["address", "operatingLocation"],
  details: ["additionalDetails", "notesFromApplicant"],
};

function normalizeDocumentField(field: string): string {
  return field.replace(/(Url|Document|File|PublicId)$/g, "");
}

export function documentUrlCandidates(field: string): string[] {
  const aliases = DOCUMENT_ALIASES[field] ?? DOCUMENT_ALIASES[normalizeDocumentField(field)] ?? [];
  const bases = [field, ...aliases];
  const candidates = new Set<string>();

  for (const base of bases) {
    const normalized = normalizeDocumentField(base);
    if (!normalized || normalized.toLowerCase().includes("bvn")) continue;
    candidates.add(`${normalized}Url`);
    candidates.add(`${normalized}DocumentUrl`);
    candidates.add(`${normalized}FileUrl`);
  }

  return [...candidates];
}

export function documentPublicIdCandidates(field: string): string[] {
  const aliases = DOCUMENT_ALIASES[field] ?? DOCUMENT_ALIASES[normalizeDocumentField(field)] ?? [];
  const bases = [field, ...aliases];
  const candidates = new Set<string>();

  for (const base of bases) {
    const normalized = normalizeDocumentField(base);
    if (!normalized || normalized.toLowerCase().includes("bvn")) continue;
    candidates.add(`${normalized}PublicId`);
    candidates.add(`${normalized}DocumentPublicId`);
    candidates.add(`${normalized}FilePublicId`);
  }

  return [...candidates];
}
