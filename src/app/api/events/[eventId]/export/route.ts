import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase, prisma } from "@/lib/db";
import { escapeCsv } from "@/lib/http";

export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  await connectToDatabase();
  const { eventId } = await params;
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: organization!.id },
    include: { formFields: { orderBy: { order: "asc" } } },
  });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const registrations = await prisma.registration.findMany({
    where: { eventId, organizationId: organization!.id },
    orderBy: { createdAt: "desc" },
  });
  const headers = ["Registration ID", "Name", "Email", "Phone", "Ticket", "Registered at", ...event.formFields.map((field) => field.label)];
  const rows = registrations.map((registration) => {
    const answers = registration.answers as Record<string, string | string[]>;
    const dynamicValues = event.formFields.map((field) => {
      const value = answers[field.id];
      return Array.isArray(value) ? value.join(", ") : value ?? "";
    });
    return [
      registration.registrationId,
      registration.attendeeName,
      registration.attendeeEmail,
      registration.attendeePhone,
      registration.ticketName,
      registration.createdAt.toISOString(),
      ...dynamicValues,
    ];
  });
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
    },
  });
}
