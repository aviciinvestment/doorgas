-- AlterTable
ALTER TABLE "DeliveryPersonnel" ADD COLUMN     "currentLatitude" DECIMAL(10,7),
ADD COLUMN     "currentLongitude" DECIMAL(10,7),
ADD COLUMN     "locationUpdatedAt" TIMESTAMP(3);
