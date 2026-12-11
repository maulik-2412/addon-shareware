import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { prisma } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { eventInputToPrisma, eventRelations, eventToResponse } from "@/lib/events";
import { eventInput } from "@/lib/validation";

export async function GET() {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const events = await prisma.event.findMany({
    where: { organizationId: organization!.id },
    include: eventRelations,
    orderBy: { eventDate: "asc" },
  });
  return NextResponse.json({ events: events.map(eventToResponse) });
}

export async function POST(request: Request) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  try {
    const data = eventInput.parse(await request.json());
    await connectToDatabase();
    const event = await prisma.event.create({
      data: {
        ...eventInputToPrisma(data),
        organization: { connect: { id: organization!.id } },
        theme: data.theme,
        tickets: {
          create: data.tickets.map((ticket, order) => ({
            name: ticket.name,
            description: ticket.description,
            quantity: ticket.quantity,
            remaining: ticket.quantity,
            order,
          })),
        },
        formFields: {
          create: data.formFields.map((field, order) => ({
            label: field.label,
            type: field.type,
            required: field.required,
            options: field.options,
            order,
          })),
        },
        sections: {
          create: data.sections.map((section, order) => ({
            sectionKey: section.id,
            type: section.type,
            title: section.title,
            content: section.content,
            items: section.items,
            order,
          })),
        },
      },
      include: eventRelations,
    });
    return NextResponse.json({ event: eventToResponse(event) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "POST /api/events");
  }
}
