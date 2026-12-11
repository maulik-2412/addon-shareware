import EventManagement from "@/components/EventManagement";

export const instant = false;

export default async function EventManagementPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <EventManagement eventId={eventId} />;
}
