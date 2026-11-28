-- CreateTable
CREATE TABLE "SiteSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "supportEmail" TEXT NOT NULL DEFAULT 'hello@doorgas.ng',
    "supportPhone" TEXT NOT NULL DEFAULT '',
    "supportLocation" TEXT NOT NULL DEFAULT 'Onitsha, Anambra State, Nigeria',
    "supportHours" TEXT NOT NULL DEFAULT 'Monday to Saturday, 8:00am to 6:00pm WAT',
    "footerTagline" TEXT NOT NULL DEFAULT 'A trusted marketplace for cooking gas. Discover verified businesses, compare prices, follow the ones you trust and order for delivery.',
    "footerNote" TEXT NOT NULL DEFAULT 'Built for Onitsha, designed to grow across Nigeria.',
    "dispatchEmail" TEXT NOT NULL DEFAULT '',
    "heroTitle" TEXT NOT NULL DEFAULT 'Cooking gas delivery you can trust',
    "heroSubtitle" TEXT NOT NULL DEFAULT 'Find verified vendors near you, compare prices, and order cooking gas with confidence.',
    "announcementBar" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("id")
);

INSERT INTO "SiteSetting" ("id", "updatedAt") VALUES ('default', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
