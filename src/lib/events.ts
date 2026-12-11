import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import type { eventInput } from "@/lib/validation";

type EventInput = z.infer<typeof eventInput>;

export const eventRelations = {
  tickets: { orderBy: { order: "asc" as const } },
  formFields: { orderBy: { order: "asc" as const } },
  sections: { orderBy: { order: "asc" as const } },
};

export type EventWithRelations = Prisma.EventGetPayload<{ include: typeof eventRelations }>;

type EventScalarData = Pick<
  Prisma.EventUncheckedCreateInput,
  | "name"
  | "slug"
  | "description"
  | "category"
  | "eventDate"
  | "startTime"
  | "endTime"
  | "venue"
  | "mode"
  | "organizerName"
  | "organizerEmail"
  | "organizerPhone"
  | "bannerUrl"
  | "logoUrl"
  | "status"
  | "registrationOpen"
  | "registrationStart"
  | "registrationEnd"
  | "maxRegistrations"
  | "theme"
>;

export function eventToResponse(event: EventWithRelations) {
  return {
    ...event,
    _id: event.id,
    mode: event.mode === "in_person" ? "in-person" : event.mode,
    tickets: event.tickets.map((ticket) => ({ ...ticket, _id: ticket.id })),
    formFields: event.formFields.map((field) => ({
      ...field,
      _id: field.id,
    })),
    sections: event.sections.map((section) => ({
      ...section,
      id: section.sectionKey,
    })),
  };
}

export function eventInputToPrisma(data: EventInput) {
  const eventData: EventScalarData = {
    name: data.name,
    slug: data.slug,
    description: data.description,
    category: data.category,
    eventDate: data.eventDate,
    startTime: data.startTime,
    endTime: data.endTime,
    venue: data.venue,
    mode: data.mode === "in-person" ? "in_person" : "online",
    organizerName: data.organizerName,
    organizerEmail: data.organizerEmail,
    organizerPhone: data.organizerPhone,
    bannerUrl: data.bannerUrl,
    logoUrl: data.logoUrl,
    status: data.status,
    registrationOpen: data.registrationOpen,
    registrationStart: data.registrationStart,
    registrationEnd: data.registrationEnd,
    maxRegistrations: data.maxRegistrations,
    theme: data.theme,
  };
  return eventData;
}

export function registrationToResponse<T extends { id: string }>(registration: T) {
  return { ...registration, _id: registration.id };
}
