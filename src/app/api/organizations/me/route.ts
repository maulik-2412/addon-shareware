import { NextResponse } from "next/server";
import { requireOrganization } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { prisma } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { z } from "zod";

const profileInput = z.object({
  logoUrl: z.string().max(500),
});

export async function PATCH(request: Request) {
  const { organization, response } = await requireOrganization();
  if (response) return response;
  try {
    const data = profileInput.parse(await request.json());
    await connectToDatabase();
    const updated = await prisma.organization.update({
      where: { id: organization!.id },
      data,
      select: { id: true, name: true, logoUrl: true },
    });
    return NextResponse.json({ organization: updated });
  } catch (error) {
    return errorResponse(error);
  }
}
