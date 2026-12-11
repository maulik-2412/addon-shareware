import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { connectToDatabase, prisma } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { sendRegistrationConfirmation } from "@/lib/mail";
import { registrationInput } from "@/lib/validation";

class RegistrationUnavailableError extends Error {}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const { ticketId, answers } = registrationInput.parse(await request.json());
    await connectToDatabase();
    const event = await prisma.event.findFirst({
      where: { slug, status: "published" },
      include: {
        tickets: { orderBy: { order: "asc" } },
        formFields: { orderBy: { order: "asc" } },
      },
    });
    if (!event) return NextResponse.json({ error: "This event is not available." }, { status: 404 });
    const now = new Date();
    if (!event.registrationOpen ||
      (event.registrationStart && now < new Date(event.registrationStart)) ||
      (event.registrationEnd && now > new Date(event.registrationEnd))) {
      return NextResponse.json({ error: "Registration is currently closed." }, { status: 409 });
    }

    const normalizedAnswers: Record<string, string | string[]> = {};
    for (const field of event.formFields) {
      const rawValue = answers[field.id];
      const value = Array.isArray(rawValue) ? rawValue : String(rawValue ?? "").trim();
      const hasValue = Array.isArray(value) ? value.length > 0 : Boolean(value);
      if (field.required && !hasValue) {
        return NextResponse.json({ error: `${field.label} is required.` }, { status: 400 });
      }
      if (!hasValue) continue;
      const scalar = Array.isArray(value) ? value.join(", ") : value;
      if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(scalar)) {
        return NextResponse.json({ error: `Enter a valid ${field.label.toLowerCase()}.` }, { status: 400 });
      }
      if (field.type === "phone" && !/^\+?[0-9\s().-]{7,20}$/.test(scalar)) {
        return NextResponse.json({ error: `Enter a valid ${field.label.toLowerCase()}.` }, { status: 400 });
      }
      if (["dropdown", "radio", "checkbox"].includes(field.type)) {
        const selected = Array.isArray(value) ? value : [value];
        if (selected.some((option) => !field.options.includes(option))) {
          return NextResponse.json({ error: `Choose a valid option for ${field.label}.` }, { status: 400 });
        }
      }
      normalizedAnswers[field.id] = value;
    }

    const emailField = event.formFields.find((field) => field.type === "email" || /email/i.test(field.label));
    const nameField = event.formFields.find((field) => /full name|name/i.test(field.label));
    const phoneField = event.formFields.find((field) => field.type === "phone" || /phone/i.test(field.label));
    const attendeeEmail = emailField ? String(normalizedAnswers[emailField.id] ?? "") : "";
    const attendeeName = nameField ? String(normalizedAnswers[nameField.id] ?? "") : "";
    if (!attendeeEmail || !attendeeName) {
      return NextResponse.json({ error: "The form must include required name and email fields." }, { status: 400 });
    }

    const registrationId = `EVT-${randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
    const registration = await prisma.$transaction(async (transaction) => {
      const claimedTicket = await transaction.ticketCategory.updateMany({
        where: { id: ticketId, eventId: event.id, remaining: { gt: 0 } },
        data: { remaining: { decrement: 1 } },
      });
      if (claimedTicket.count !== 1) throw new RegistrationUnavailableError();

      const claimedEvent = await transaction.event.updateMany({
        where: {
          id: event.id,
          status: "published",
          registrationOpen: true,
          registrationStart: event.registrationStart,
          registrationEnd: event.registrationEnd,
          maxRegistrations: event.maxRegistrations,
          registrationCount: { lt: event.maxRegistrations },
        },
        data: { registrationCount: { increment: 1 } },
      });
      if (claimedEvent.count !== 1) throw new RegistrationUnavailableError();

      const ticket = event.tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new RegistrationUnavailableError();
      return transaction.registration.create({
        data: {
          registrationId,
          eventId: event.id,
          organizationId: event.organizationId,
          ticketId: ticket.id,
          ticketName: ticket.name,
          attendeeName,
          attendeeEmail,
          attendeePhone: phoneField ? String(normalizedAnswers[phoneField.id] ?? "") : "",
          answers: normalizedAnswers,
        },
      });
    });

    const eventUrl = `${new URL(request.url).origin}/event/${slug}`;
    try {
      await sendRegistrationConfirmation({
        to: attendeeEmail,
        name: attendeeName,
        eventName: event.name,
        registrationId: registration.registrationId,
        eventUrl,
      });
    } catch (error) {
      console.error("Could not send confirmation email:", error);
    }
    return NextResponse.json({
      registration: { registrationId: registration.registrationId, eventName: event.name, ticketName: registration.ticketName },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof RegistrationUnavailableError) {
      return NextResponse.json({ error: "This ticket category is sold out or the event is at capacity." }, { status: 409 });
    }
    return errorResponse(error);
  }
}
