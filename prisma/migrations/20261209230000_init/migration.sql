-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('draft', 'published', 'cancelled');

-- CreateEnum
CREATE TYPE "EventMode" AS ENUM ('in_person', 'online');

-- CreateEnum
CREATE TYPE "RegistrationFieldType" AS ENUM ('text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "logoUrl" VARCHAR(500) NOT NULL DEFAULT '',
    "description" VARCHAR(1000) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" VARCHAR(140) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "description" VARCHAR(5000) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "eventDate" VARCHAR(10) NOT NULL,
    "startTime" VARCHAR(5) NOT NULL,
    "endTime" VARCHAR(5) NOT NULL,
    "venue" VARCHAR(250) NOT NULL,
    "mode" "EventMode" NOT NULL DEFAULT 'in_person',
    "organizerName" VARCHAR(120) NOT NULL DEFAULT '',
    "organizerEmail" VARCHAR(254) NOT NULL DEFAULT '',
    "organizerPhone" VARCHAR(30) NOT NULL DEFAULT '',
    "bannerUrl" VARCHAR(500) NOT NULL DEFAULT '',
    "logoUrl" VARCHAR(500) NOT NULL DEFAULT '',
    "status" "EventStatus" NOT NULL DEFAULT 'draft',
    "registrationOpen" BOOLEAN NOT NULL DEFAULT true,
    "registrationStart" VARCHAR(40) NOT NULL DEFAULT '',
    "registrationEnd" VARCHAR(40) NOT NULL DEFAULT '',
    "maxRegistrations" INTEGER NOT NULL,
    "registrationCount" INTEGER NOT NULL DEFAULT 0,
    "theme" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketCategory" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(250) NOT NULL DEFAULT '',
    "quantity" INTEGER NOT NULL,
    "remaining" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TicketCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrationField" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "type" "RegistrationFieldType" NOT NULL DEFAULT 'text',
    "required" BOOLEAN NOT NULL DEFAULT false,
    "options" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RegistrationField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageSection" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "sectionKey" VARCHAR(100) NOT NULL,
    "type" VARCHAR(40) NOT NULL,
    "title" VARCHAR(100) NOT NULL DEFAULT '',
    "content" VARCHAR(3000) NOT NULL DEFAULT '',
    "items" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PageSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "registrationId" VARCHAR(20) NOT NULL,
    "eventId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ticketId" TEXT,
    "ticketName" VARCHAR(80) NOT NULL,
    "attendeeName" VARCHAR(160) NOT NULL,
    "attendeeEmail" VARCHAR(254) NOT NULL,
    "attendeePhone" VARCHAR(30) NOT NULL DEFAULT '',
    "answers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_email_key" ON "Organization"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_organizationId_eventDate_idx" ON "Event"("organizationId", "eventDate");

-- CreateIndex
CREATE INDEX "Event_organizationId_status_idx" ON "Event"("organizationId", "status");

-- CreateIndex
CREATE INDEX "TicketCategory_eventId_order_idx" ON "TicketCategory"("eventId", "order");

-- CreateIndex
CREATE INDEX "RegistrationField_eventId_order_idx" ON "RegistrationField"("eventId", "order");

-- CreateIndex
CREATE INDEX "PageSection_eventId_order_idx" ON "PageSection"("eventId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "PageSection_eventId_sectionKey_key" ON "PageSection"("eventId", "sectionKey");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_registrationId_key" ON "Registration"("registrationId");

-- CreateIndex
CREATE INDEX "Registration_organizationId_createdAt_idx" ON "Registration"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "Registration_eventId_createdAt_idx" ON "Registration"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX "Registration_eventId_ticketId_idx" ON "Registration"("eventId", "ticketId");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketCategory" ADD CONSTRAINT "TicketCategory_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrationField" ADD CONSTRAINT "RegistrationField_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageSection" ADD CONSTRAINT "PageSection_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "TicketCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
