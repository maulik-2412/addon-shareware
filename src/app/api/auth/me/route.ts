import { NextResponse } from "next/server";
import { getCurrentOrganization } from "@/lib/auth";

export async function GET() {
  const organization = await getCurrentOrganization();
  if (!organization) return NextResponse.json({ organization: null });
  return NextResponse.json({
    organization: {
      id: organization.id,
      name: organization.name,
      email: organization.email,
      logoUrl: organization.logoUrl,
    },
  });
}
