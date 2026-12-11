import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function errorResponse(error: unknown, context = "API request") {
  if (error instanceof ZodError) {
    const issues = error.issues.map(({ path, message }) => ({
      path: path.map(String).join("."),
      message,
    }));
    console.warn(`${context} rejected invalid input:`, error.issues.map(({ code, message, path }) => ({
      field: path.map(String).join(".") || "(root)",
      code,
      message,
    })));
    return NextResponse.json(
      {
        error: "Some information needs attention. Correct the listed fields and try again.",
        details: error.flatten().fieldErrors,
        issues,
      },
      { status: 400 },
    );
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
    return NextResponse.json({ error: "That email or public event link is already in use." }, { status: 409 });
  }
  console.error("API request failed:", error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
