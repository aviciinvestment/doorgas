import { z } from "zod";

const passwordSchema = z.string().min(8, "Password must be at least 8 characters");
const emailSchema = z.string().email("Invalid email address");
const nonNegativePrice = z.coerce.number().nonnegative("Price must be non-negative");
const positiveQuantity = z.coerce.number().positive("Quantity must be positive");
const bvnSchema = z.string().regex(/^\d{11}$/, "BVN must be 11 digits");
const optionalLatitude = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce
    .number()
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90")
    .optional(),
);
const optionalLongitude = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce
    .number()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180")
    .optional(),
);
const optionalDocumentUrl = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().url("Invalid document URL").optional(),
);
const optionalImageUrl = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z
    .string()
    .url("Enter a valid image URL")
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
      } catch {
        return false;
      }
    }, "Use an http or https image URL")
    .optional(),
);

function normalizeCoordinate(value: unknown): unknown {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

const latitudeSchema = z.preprocess(
  normalizeCoordinate,
  z.coerce
    .number()
    .finite("Latitude must be a number")
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
);

const longitudeSchema = z.preprocess(
  normalizeCoordinate,
  z.coerce
    .number()
    .finite("Longitude must be a number")
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
);


export const registerCustomerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7).optional(),
});

export const registerVendorSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7).optional(),
  businessName: z.string().trim().min(2, "Business name is required"),
  location: z.string().trim().min(2, "Location is required"),
  description: z.string().trim().max(1000).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const orderSchema = z.object({
  vendorId: z.string().cuid("Invalid vendor ID"),
  quantityKg: positiveQuantity,
  deliveryAddress: z.string().trim().min(5, "Delivery address is required"),
  deliveryInstructions: z.string().trim().max(500).optional(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: passwordSchema,
});

export const vendorShowcaseSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required"),
  description: z.string().trim().max(1000).optional(),
  frontageImageUrl: optionalImageUrl,
  phone: z.string().trim().max(20, "Phone number is too long").optional(),
  openingHours: z.string().trim().max(120, "Opening hours are too long").optional(),
  serviceAreas: z.string().trim().max(200, "Service areas are too long").optional(),
  location: z.string().trim().min(2, "Location is required"),
});

export const vendorProfileSchema = vendorShowcaseSchema.extend({
  active: z.boolean().optional(),
});


export const priceSchema = z.object({
  pricePerKg: nonNegativePrice,
});

export const verifyEmailSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
});

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export const registerLogisticsSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7).optional(),
});

export const vendorKycSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required"),
  businessType: z.string().trim().min(2).optional(),
  bvn: bvnSchema,
  locationDescription: z
    .string()
    .trim()
    .min(5, "Location description is required"),
  latitude: optionalLatitude,
  longitude: optionalLongitude,
  details: z.string().trim().max(1000).optional(),
});

export const courierKycSchema = z.object({
  bvn: bvnSchema,
  vehicleRegistrationUrl: optionalDocumentUrl,
  vehicleType: z.string().trim().min(1, "Vehicle type is required"),
  plateNumber: z.string().trim().min(1, "Plate number is required"),
  locationDescription: z
    .string()
    .trim()
    .min(5, "Location description is required"),
  latitude: optionalLatitude,
  longitude: optionalLongitude,
  details: z.string().trim().max(1000).optional(),
});

export const locationCoordinatesSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
});

export const courierLocationSchema = locationCoordinatesSchema.extend({
  orderId: z.string().cuid("Invalid delivery.").optional(),
});

export type RegisterCustomerInput = z.infer<typeof registerCustomerSchema>;
export type RegisterVendorInput = z.infer<typeof registerVendorSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VendorProfileInput = z.infer<typeof vendorProfileSchema>;
export type PriceInput = z.infer<typeof priceSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type RegisterLogisticsInput = z.infer<typeof registerLogisticsSchema>;
export type VendorKycInput = z.infer<typeof vendorKycSchema>;
export type CourierKycInput = z.infer<typeof courierKycSchema>;
export type LocationCoordinatesInput = z.infer<typeof locationCoordinatesSchema>;
export type CourierLocationInput = z.infer<typeof courierLocationSchema>;
