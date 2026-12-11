import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectToDatabase, prisma } from "@/lib/db";

const cookieName = "event-platform-session";
const secret = process.env.AUTH_SECRET;

function getSecret() {
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random value of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(organizationId: string) {
  const token = await new SignJWT({ sub: organizationId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getCurrentOrganization() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  let subject: string | undefined;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    subject = payload.sub;
  } catch {
    return null;
  }
  if (!subject) return null;
  await connectToDatabase();
  return prisma.organization.findUnique({
    where: { id: subject },
    select: { id: true, name: true, email: true, phone: true, logoUrl: true, description: true },
  });
}

export async function requireOrganization() {
  const organization = await getCurrentOrganization();
  if (!organization) {
    return {
      organization: null,
      response: NextResponse.json({ error: "Please sign in to continue." }, { status: 401 }),
    };
  }
  return { organization, response: null };
}

export async function hashPassword(password: string) {
  return hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}
