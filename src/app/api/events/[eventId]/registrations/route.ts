import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase, prisma } from "@/lib/db";
import { registrationToResponse } from "@/lib/events";

type RouteContext = { params: Promise<{ eventId: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const { eventId } = await params;
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: organization!.id },
    select: { id: true },
  });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });

  const search = new URL(request.url).searchParams;
  const where: Prisma.RegistrationWhereInput = {
    eventId: event.id,
    organizationId: organization!.id,
  };
  const term = search.get("search")?.trim();
  if (term) {
    where.OR = [
      { attendeeName: { contains: term, mode: "insensitive" } },
      { attendeeEmail: { contains: term, mode: "insensitive" } },
      { attendeePhone: { contains: term, mode: "insensitive" } },
    ];
  }
  const ticketId = search.get("ticket");
  if (ticketId) where.ticketId = ticketId;
  const from = search.get("from");
  const to = search.get("to");
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
    };
  }
  const [registrations, tickets] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { createdAt: "desc" } }),
    prisma.ticketCategory.findMany({ where: { eventId: event.id }, orderBy: { order: "asc" } }),
  ]);
  return NextResponse.json({
    registrations: registrations.map(registrationToResponse),
    tickets: tickets.map((ticket) => ({ ...ticket, _id: ticket.id })),
  });
}
