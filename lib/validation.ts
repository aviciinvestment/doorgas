import { z } from "zod";

const passwordSchema = z.string().min(8, "Password must be at least 8 characters");
const emailSchema = z.string().email("Invalid email address");
const nonNegativePrice = z.coerce.number().nonnegative("Price must be non-negative");
const positiveQuantity = z.coerce.number().positive("Quantity must be positive");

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

export const vendorProfileSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required"),
  description: z.string().trim().max(1000).optional(),
  location: z.string().trim().min(2, "Location is required"),
  active: z.boolean().optional(),
});

export const priceSchema = z.object({
  pricePerKg: nonNegativePrice,
});

export type RegisterCustomerInput = z.infer<typeof registerCustomerSchema>;
export type RegisterVendorInput = z.infer<typeof registerVendorSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VendorProfileInput = z.infer<typeof vendorProfileSchema>;
export type PriceInput = z.infer<typeof priceSchema>;
