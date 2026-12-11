type ValidationIssue = { path: string; message: string };

const fieldLabels: Record<string, string> = {
  name: "Event name",
  slug: "Public event link",
  description: "Event description",
  category: "Category",
  eventDate: "Event date",
  startTime: "Start time",
  endTime: "End time",
  venue: "Venue or meeting details",
  mode: "Event format",
  organizerName: "Organizer name",
  organizerEmail: "Contact email",
  organizerPhone: "Contact phone",
  registrationOpen: "Registration status",
  registrationStart: "Registration start",
  registrationEnd: "Registration end",
  maxRegistrations: "Maximum registrations",
  label: "Field label",
  type: "Field type",
  required: "Required setting",
  options: "Field options",
  quantity: "Ticket quantity",
  primaryColor: "Accent color",
  backgroundColor: "Page background",
};

function humanizeSegment(segment: string) {
  return fieldLabels[segment] ?? segment.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (letter) => letter.toUpperCase());
}

function formatValidationPath(path: string) {
  const parts = path.split(".");
  const collectionLabels: Record<string, string> = {
    tickets: "Ticket category",
    formFields: "Registration field",
    sections: "Landing-page section",
  };
  const collection = collectionLabels[parts[0]];
  if (collection && /^\d+$/.test(parts[1] ?? "")) {
    const itemNumber = Number(parts[1]) + 1;
    const itemFieldLabels: Record<string, Record<string, string>> = {
      tickets: { name: "Ticket name", description: "Ticket description", quantity: "Ticket quantity" },
      formFields: { label: "Registration field label" },
      sections: { title: "Section heading", content: "Section text" },
    };
    const labels = itemFieldLabels[parts[0]] ?? {};
    return [
      collection + " " + itemNumber,
      ...parts.slice(2).map((segment) => labels[segment] ?? humanizeSegment(segment)),
    ].join(" → ");
  }
  return parts.map(humanizeSegment).join(" → ") || "Submitted information";
}

export async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const data = payload as {
      error?: string;
      issues?: ValidationIssue[];
      details?: Record<string, string[]>;
    };
    const issues = Array.isArray(data.issues)
      ? data.issues
      : Object.entries(data.details ?? {}).flatMap(([path, messages]) =>
          messages.map((message) => ({ path, message })),
        );
    const visibleIssues = issues.slice(0, 8).map(
      ({ path, message }) => `• ${formatValidationPath(path)}: ${message}`,
    );
    if (issues.length > visibleIssues.length) {
      visibleIssues.push(`• And ${issues.length - visibleIssues.length} more issue(s).`);
    }
    throw new Error([
      data.error || "The request could not be completed.",
      ...visibleIssues,
    ].join("\n"));
  }
  return payload as T;
}

export async function uploadImage(file: File) {
  const body = new FormData();
  body.set("file", file);
  const response = await fetch("/api/uploads", { method: "POST", body });
  const payload = await response.json() as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error || "Image upload failed.");
  return payload.url;
}
