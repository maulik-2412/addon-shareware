import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { errorResponse } from "@/lib/http";

const loginInput = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  try {
    const { email, password } = loginInput.parse(await request.json());
    await connectToDatabase();
    const organization = await prisma.organization.findUnique({ where: { email: email.toLowerCase() } });
    if (!organization || !(await verifyPassword(password, organization.passwordHash))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    await createSession(organization.id);
    return NextResponse.json({
      organization: { id: organization.id, name: organization.name, email: organization.email },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
