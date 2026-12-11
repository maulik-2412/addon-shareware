import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase, prisma } from "@/lib/db";
import { eventRelations, eventToResponse, registrationToResponse } from "@/lib/events";

export async function GET() {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const ownerFilter = { organizationId: organization!.id };
  const today = new Date().toISOString().slice(0, 10);
  const [totalEvents, activeEvents, totalRegistrations, upcoming, past, recent] = await Promise.all([
    prisma.event.count({ where: ownerFilter }),
    prisma.event.count({ where: { ...ownerFilter, status: "published", registrationOpen: true } }),
    prisma.registration.count({ where: ownerFilter }),
    prisma.event.findMany({
      where: { ...ownerFilter, eventDate: { gte: today }, status: { not: "cancelled" } },
      include: eventRelations,
      orderBy: { eventDate: "asc" },
      take: 5,
    }),
    prisma.event.findMany({
      where: { ...ownerFilter, eventDate: { lt: today } },
      include: eventRelations,
      orderBy: { eventDate: "desc" },
      take: 5,
    }),
    prisma.registration.findMany({
      where: ownerFilter,
      select: {
        id: true,
        attendeeName: true,
        attendeeEmail: true,
        ticketName: true,
        createdAt: true,
        event: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);
  return NextResponse.json({
    totalEvents,
    activeEvents,
    totalRegistrations,
    upcomingEvents: upcoming.map(eventToResponse),
    pastEvents: past.map(eventToResponse),
    recentRegistrations: recent.map((registration) => ({
      ...registrationToResponse(registration),
      eventId: registration.event,
    })),
  });
}
