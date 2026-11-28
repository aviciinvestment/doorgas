"use server";

import type { Prisma } from "@prisma/client";
import type { ZodError } from "zod";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { formatNaira } from "@/lib/money";
import { locationCoordinatesSchema } from "@/lib/validation";

const EARTH_RADIUS_KM = 6371;
const MAX_VENDORS = 5;
const GENERIC_ERROR = "Unable to find nearby vendors. Please try again.";

type CoordinateRecord = {
  latitude: Prisma.Decimal | null;
  longitude: Prisma.Decimal | null;
};

type NearestVendor = {
  id: string;
  businessName: string;
  location: string;
  distanceKm: number;
  pricePerKg: string | null;
  priceLabel: string;
  latitude: number;
  longitude: number;
};

function toFiniteNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (!value) return null;
  const number = value.toNumber();
  return Number.isFinite(number) ? number : null;
}

function haversineDistanceKm(
  latitude: number,
  longitude: number,
  vendorLatitude: number,
  vendorLongitude: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(vendorLatitude - latitude);
  const deltaLongitude = toRadians(vendorLongitude - longitude);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(vendorLatitude)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

function vendorCoordinates(vendor: {
  locations: CoordinateRecord[];
}): { latitude: number; longitude: number } | null {
  for (const record of vendor.locations) {
    const latitude = toFiniteNumber(record.latitude);
    const longitude = toFiniteNumber(record.longitude);
    if (latitude !== null && longitude !== null) return { latitude, longitude };
  }

  return null;
}

function fieldErrorsFrom(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      errors[key] = messages;
    }
  }

  return errors;
}

export async function findNearestVendorsAction(
  input: unknown,
): Promise<ActionResult<NearestVendor[]>> {
  try {
    await assertSameOrigin();
    await requireRole("CUSTOMER");

    const parsed = locationCoordinatesSchema.safeParse(input);
    if (!parsed.success) {
      return actionError("Enter valid coordinates to find nearby vendors.", fieldErrorsFrom(parsed.error));
    }

    const vendors = await prisma.vendorProfile.findMany({
      where: { status: "APPROVED", active: true },
      select: {
        id: true,
        businessName: true,
        location: true,
        pricePerKg: true,
        prices: {
          orderBy: { effectiveAt: "desc" },
          take: 1,
          select: { pricePerKg: true },
        },
        locations: {
          orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
          select: { latitude: true, longitude: true },
        },
      },
    });

    const results: NearestVendor[] = [];

    for (const vendor of vendors) {
      const coordinates = vendorCoordinates(vendor);
      if (!coordinates) continue;

      const price = vendor.pricePerKg ?? vendor.prices[0]?.pricePerKg ?? null;
      const distanceKm = haversineDistanceKm(
        parsed.data.latitude,
        parsed.data.longitude,
        coordinates.latitude,
        coordinates.longitude,
      );

      results.push({
        id: vendor.id,
        businessName: vendor.businessName,
        location: vendor.location,
        distanceKm: Number(distanceKm.toFixed(2)),
        pricePerKg: price ? price.toFixed(2) : null,
        priceLabel: price ? `${formatNaira(price)} / kg` : "Price on request",
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });
    }

    results.sort((a, b) => a.distanceKm - b.distanceKm);
    return actionSuccess(results.slice(0, MAX_VENDORS));
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return actionError("Sign in as a customer to find nearby vendors.");
    }
    return actionError(GENERIC_ERROR);
  }
}
