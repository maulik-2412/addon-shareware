import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { organizationSignupInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const data = organizationSignupInput.parse(await request.json());
    await connectToDatabase();
    const { password, ...organizationData } = data;
    const organization = await prisma.organization.create({
      data: {
        ...organizationData,
        email: data.email.toLowerCase(),
        passwordHash: await hashPassword(password),
      },
    });
    await createSession(organization.id);
    return NextResponse.json({
      organization: { id: organization.id, name: organization.name, email: organization.email },
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
