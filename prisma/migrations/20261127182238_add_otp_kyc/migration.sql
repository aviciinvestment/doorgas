-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'KYC_SUBMITTED';
ALTER TYPE "NotificationType" ADD VALUE 'KYC_APPROVED';
ALTER TYPE "NotificationType" ADD VALUE 'KYC_REJECTED';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "EmailVerificationCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailVerificationCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VendorKycSubmission" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "businessType" TEXT,
    "bvn" TEXT NOT NULL,
    "cacDocumentUrl" TEXT NOT NULL,
    "landCertificateUrl" TEXT NOT NULL,
    "locationDescription" TEXT NOT NULL,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "details" TEXT,
    "status" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VendorKycSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierKycSubmission" (
    "id" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "bvn" TEXT NOT NULL,
    "idDocumentUrl" TEXT NOT NULL,
    "proofOfAddressUrl" TEXT NOT NULL,
    "vehicleRegistrationUrl" TEXT,
    "locationDescription" TEXT NOT NULL,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "details" TEXT,
    "status" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourierKycSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EmailVerificationCode_userId_createdAt_idx" ON "EmailVerificationCode"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VendorKycSubmission_status_idx" ON "VendorKycSubmission"("status");

-- CreateIndex
CREATE INDEX "VendorKycSubmission_vendorId_idx" ON "VendorKycSubmission"("vendorId");

-- CreateIndex
CREATE INDEX "CourierKycSubmission_status_idx" ON "CourierKycSubmission"("status");

-- CreateIndex
CREATE INDEX "CourierKycSubmission_personnelId_idx" ON "CourierKycSubmission"("personnelId");

-- AddForeignKey
ALTER TABLE "EmailVerificationCode" ADD CONSTRAINT "EmailVerificationCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorKycSubmission" ADD CONSTRAINT "VendorKycSubmission_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "VendorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierKycSubmission" ADD CONSTRAINT "CourierKycSubmission_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "DeliveryPersonnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
