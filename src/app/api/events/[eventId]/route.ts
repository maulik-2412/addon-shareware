import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase, prisma } from "@/lib/db";
import { eventInputToPrisma, eventRelations, eventToResponse } from "@/lib/events";
import { errorResponse } from "@/lib/http";
import { eventInput } from "@/lib/validation";

type RouteContext = { params: Promise<{ eventId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const { eventId } = await params;
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: organization!.id },
    include: eventRelations,
  });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ event: eventToResponse(event) });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  try {
    const data = eventInput.parse(await request.json());
    await connectToDatabase();
    const { eventId } = await params;
    const existing = await prisma.event.findFirst({
      where: { id: eventId, organizationId: organization!.id },
      include: eventRelations,
    });
    if (!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });

    const existingTickets = new Map(existing.tickets.map((ticket) => [ticket.id, ticket]));
    const invalidTicketIndex = data.tickets.findIndex((ticket) => {
      const current = ticket._id ? existingTickets.get(ticket._id) : undefined;
      return current !== undefined && ticket.quantity < current.quantity - current.remaining;
    });
    if (invalidTicketIndex >= 0) {
      const invalidTicket = data.tickets[invalidTicketIndex];
      console.warn("PATCH /api/events/[eventId] rejected a ticket quantity below tickets already claimed.", {
        eventId: existing.id,
        ticketId: invalidTicket._id,
        field: `tickets.${invalidTicketIndex}.quantity`,
      });
      return NextResponse.json({
        error: "A ticket quantity is below the number already claimed.",
        issues: [{
          path: `tickets.${invalidTicketIndex}.quantity`,
          message: `Ticket quantity for ${invalidTicket.name} cannot be less than the number already claimed.`,
        }],
      }, { status: 400 });
    }

    const existingFields = new Set(existing.formFields.map((field) => field.id));
    const existingSectionKeys = new Set(existing.sections.map((section) => section.sectionKey));
    const scalarData = eventInputToPrisma(data);

    await prisma.$transaction(async (transaction) => {
      await transaction.event.update({
        where: { id: existing.id },
        data: scalarData,
      });

      const retainedTicketIds: string[] = [];
      for (const [order, ticket] of data.tickets.entries()) {
        const current = ticket._id ? existingTickets.get(ticket._id) : undefined;
        const sold = current ? current.quantity - current.remaining : 0;
        const ticketData = {
          name: ticket.name,
          description: ticket.description,
          quantity: ticket.quantity,
          remaining: ticket.quantity - sold,
          order,
        };
        if (current) {
          retainedTicketIds.push(current.id);
          await transaction.ticketCategory.update({
            where: { id: current.id },
            data: ticketData,
          });
        } else {
          await transaction.ticketCategory.create({
            data: { ...ticketData, eventId: existing.id },
          });
        }
      }
      await transaction.ticketCategory.deleteMany({
        where: {
          eventId: existing.id,
          ...(retainedTicketIds.length ? { id: { notIn: retainedTicketIds } } : {}),
        },
      });

      const retainedFieldIds: string[] = [];
      for (const [order, field] of data.formFields.entries()) {
        const fieldData = {
          label: field.label,
          type: field.type,
          required: field.required,
          options: field.options,
          order,
        };
        if (field._id && existingFields.has(field._id)) {
          retainedFieldIds.push(field._id);
          await transaction.registrationField.update({
            where: { id: field._id },
            data: fieldData,
          });
        } else {
          await transaction.registrationField.create({
            data: { ...fieldData, eventId: existing.id },
          });
        }
      }
      await transaction.registrationField.deleteMany({
        where: {
          eventId: existing.id,
          ...(retainedFieldIds.length ? { id: { notIn: retainedFieldIds } } : {}),
        },
      });

      const retainedSectionKeys: string[] = [];
      for (const [order, section] of data.sections.entries()) {
        retainedSectionKeys.push(section.id);
        const sectionData = {
          type: section.type,
          title: section.title,
          content: section.content,
          items: section.items,
          order,
        };
        if (existingSectionKeys.has(section.id)) {
          await transaction.pageSection.update({
            where: { eventId_sectionKey: { eventId: existing.id, sectionKey: section.id } },
            data: sectionData,
          });
        } else {
          await transaction.pageSection.create({
            data: { ...sectionData, eventId: existing.id, sectionKey: section.id },
          });
        }
      }
      await transaction.pageSection.deleteMany({
        where: {
          eventId: existing.id,
          ...(retainedSectionKeys.length ? { sectionKey: { notIn: retainedSectionKeys } } : {}),
        },
      });
    });

    const updated = await prisma.event.findUnique({ where: { id: existing.id }, include: eventRelations });
    if (!updated) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json({ event: eventToResponse(updated) });
  } catch (error) {
    return errorResponse(error, "PATCH /api/events/[eventId]");
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const { eventId } = await params;
  const deleted = await prisma.event.deleteMany({
    where: { id: eventId, organizationId: organization!.id },
  });
  if (deleted.count === 0) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
