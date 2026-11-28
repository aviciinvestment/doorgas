ALTER TABLE "VendorPrice" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "VendorPrice_vendorId_active_idx" ON "VendorPrice"("vendorId", "active");
