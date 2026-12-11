import { NextResponse } from "next/server";
import { connectToDatabase, prisma } from "@/lib/db";
import { eventRelations, eventToResponse } from "@/lib/events";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connectToDatabase();
  const { slug } = await params;
  const event = await prisma.event.findFirst({
    where: { slug, status: "published" },
    include: eventRelations,
  });
  if (!event) return NextResponse.json({ error: "This event is not available." }, { status: 404 });
  const organization = await prisma.organization.findUnique({
    where: { id: event.organizationId },
    select: { name: true, logoUrl: true },
  });
  return NextResponse.json({ event: eventToResponse(event), organization });
}
