import EventEditor from "@/components/EventEditor";

export const instant = false;

export default async function EditEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <EventEditor eventId={eventId} />;
}
