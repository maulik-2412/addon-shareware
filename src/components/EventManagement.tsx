"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, Pencil, Search, Trash2, Users } from "lucide-react";
import AppShell from "@/components/AppShell";
import { apiRequest } from "@/lib/client";

type Ticket = { _id: string; name: string; quantity: number; remaining: number };
type EventRecord = {
  _id: string; name: string; slug: string; description: string; category: string; eventDate: string; startTime: string;
  endTime: string; venue: string; mode: "in-person" | "online"; organizerName: string; organizerEmail: string;
  organizerPhone: string; bannerUrl: string; logoUrl: string; status: "draft" | "published" | "cancelled";
  registrationOpen: boolean; registrationStart: string; registrationEnd: string; maxRegistrations: number;
  registrationCount: number; tickets: Ticket[]; formFields: Array<Record<string, unknown>>; sections: Array<Record<string, unknown>>;
  theme: { primaryColor: string; backgroundColor: string };
};
type Registration = {
  _id: string; registrationId: string; attendeeName: string; attendeeEmail: string; attendeePhone: string;
  ticketId: string; ticketName: string; createdAt: string; answers: Record<string, string | string[]>;
};

export default function EventManagement({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [search, setSearch] = useState("");
  const [ticketFilter, setTicketFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Registration | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (ticketFilter) query.set("ticket", ticketFilter);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    try {
      const [eventResult, registrationResult] = await Promise.all([
        apiRequest<{ event: EventRecord }>(`/api/events/${eventId}`),
        apiRequest<{ registrations: Registration[] }>(`/api/events/${eventId}/registrations?${query}`),
      ]);
      setEvent(eventResult.event);
      setRegistrations(registrationResult.registrations);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load event details.");
    } finally {
      setLoading(false);
    }
  }, [eventId, search, ticketFilter, from, to]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const tickets = useMemo(() => event?.tickets ?? [], [event]);
  const registrationBreakdown = useMemo(() => tickets.map((ticket) => ({
    ...ticket,
    count: Math.max(0, ticket.quantity - ticket.remaining),
  })), [tickets]);

  async function updateEvent(patch: Partial<EventRecord>) {
    if (!event) return;
    setBusy(true);
    setError("");
    try {
      const updated = await apiRequest<{ event: EventRecord }>(`/api/events/${eventId}`, {
        method: "PATCH",
        body: JSON.stringify({ ...event, ...patch }),
      });
      setEvent(updated.event);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update this event.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEvent() {
    if (!window.confirm("Delete this event and its participant records? This cannot be undone.")) return;
    setBusy(true);
    try {
      await apiRequest(`/api/events/${eventId}`, { method: "DELETE" });
      router.push("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the event.");
      setBusy(false);
    }
  }

  return <AppShell>
    {loading ? <div className="panel empty-state">Loading event details…</div> : !event ? <div className="panel empty-state"><strong>Event not found.</strong>{error || "This event may have been removed."}<div style={{ marginTop: 12 }}><Link href="/dashboard" className="button-outline">Back to overview</Link></div></div> : <>
      <header className="page-heading"><div><span className="eyebrow">{event.category.toUpperCase()} · {event.eventDate}</span><h1>{event.name}</h1><p>{event.venue} · {event.startTime} to {event.endTime}</p></div><div className="event-toolbar"><Link className="button-outline" href={`/events/${eventId}/edit`}><Pencil size={13} /> Edit event</Link>{event.status === "published" && <a className="button-outline" href={`/event/${event.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={13} /> View page</a>}<button className="button-outline button-danger" disabled={busy} onClick={() => void removeEvent()}><Trash2 size={13} /> Delete</button></div></header>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="stat-grid" aria-label="Event registration statistics">
        <article className="stat-card"><div className="stat-label">Total registrations <span className="stat-icon"><Users /></span></div><strong className="stat-value">{event.registrationCount}</strong><div className="stat-foot">Across all ticket categories</div></article>
        <article className="stat-card"><div className="stat-label">Seats remaining <span className="stat-icon"><span style={{ fontFamily: "Georgia,serif" }}>✳</span></span></div><strong className="stat-value">{Math.max(0, event.maxRegistrations - event.registrationCount)}</strong><div className="stat-foot">Event limit: {event.maxRegistrations}</div></article>
        <article className="stat-card"><div className="stat-label">Event status <span className="stat-icon"><span style={{ fontFamily: "Georgia,serif" }}>↗</span></span></div><strong className="stat-value" style={{ fontSize: 20 }}>{event.status === "published" ? event.registrationOpen ? "Live" : "Closed" : event.status === "cancelled" ? "Cancelled" : "Draft"}</strong><div className="stat-foot">Public page: /event/{event.slug}</div></article>
      </section>
      <div className="management-grid">
        <section className="panel">
          <div className="panel-header"><div><h2>Your people</h2><p>{registrations.length} participant{registrations.length === 1 ? "" : "s"} in this view.</p></div><a className="button-outline" href={`/api/events/${eventId}/export`}><Download size={13} /> Export CSV</a></div>
          <div className="filter-bar">
            <label style={{ position: "relative", flex: "1 1 190px" }}><Search size={13} style={{ position: "absolute", left: 10, top: 10, color: "#989c93" }} /><input className="filter-input" style={{ paddingLeft: 29 }} placeholder="Search name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
            <select className="filter-input" value={ticketFilter} onChange={(e) => setTicketFilter(e.target.value)}><option value="">All ticket types</option>{tickets.map((ticket) => <option key={ticket._id} value={ticket._id}>{ticket.name}</option>)}</select>
            <input aria-label="Registered from" className="filter-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <input aria-label="Registered to" className="filter-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="participant-table-wrap"><table className="participant-table"><thead><tr><th>PARTICIPANT</th><th>TICKET</th><th>REGISTERED</th><th>REGISTRATION ID</th><th></th></tr></thead><tbody>
            {registrations.map((person) => <tr key={person._id}><td>{person.attendeeName}<br /><span className="muted-hint">{person.attendeeEmail}{person.attendeePhone ? ` · ${person.attendeePhone}` : ""}</span></td><td>{person.ticketName}</td><td>{new Date(person.createdAt).toLocaleDateString()}</td><td>{person.registrationId}</td><td><button type="button" className="button-outline" style={{ minHeight: 28, padding: "0 8px", fontSize: 9 }} onClick={() => setSelectedPerson(person)}>Details</button></td></tr>)}
          </tbody></table>{!registrations.length && <div className="empty-state"><strong>No registrations to show.</strong>Try changing your filters or share your event page.</div>}</div>
        </section>
        <aside style={{ display: "grid", alignContent: "start", gap: 12 }}>
          <section className="detail-card"><h3>Ticket categories</h3>{registrationBreakdown.map((ticket) => <div className="detail-line" key={ticket._id}><span>{ticket.name} · {ticket.count}/{ticket.quantity}</span><strong>{ticket.remaining} left</strong></div>)}</section>
          <section className="detail-card"><h3>Event controls</h3><div className="detail-line"><span>Publishing</span><strong>{event.status}</strong></div><button className="button-outline" style={{ width: "100%", marginTop: 12 }} disabled={busy} onClick={() => void updateEvent({ status: event.status === "published" ? "draft" : "published" })}>{event.status === "published" ? "Unpublish page" : "Publish event"}</button><button className={`button-outline ${event.registrationOpen ? "button-danger" : ""}`} style={{ width: "100%", marginTop: 8 }} disabled={busy} onClick={() => void updateEvent({ registrationOpen: !event.registrationOpen })}>{event.registrationOpen ? "Close registrations" : "Open registrations"}</button></section>
        </aside>
      </div>
      {selectedPerson && <div className="dialog-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedPerson(null); }}><section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="participant-details-title"><div className="panel-header"><div><span className="eyebrow">REGISTRATION DETAILS</span><h2 id="participant-details-title">{selectedPerson.attendeeName}</h2></div><button className="icon-button" aria-label="Close participant details" onClick={() => setSelectedPerson(null)}>×</button></div><div className="detail-dialog-body"><div className="detail-line"><span>Email</span><strong>{selectedPerson.attendeeEmail}</strong></div><div className="detail-line"><span>Phone</span><strong>{selectedPerson.attendeePhone || "Not provided"}</strong></div><div className="detail-line"><span>Ticket</span><strong>{selectedPerson.ticketName}</strong></div><div className="detail-line"><span>Registration ID</span><strong>{selectedPerson.registrationId}</strong></div><div className="detail-line"><span>Registered</span><strong>{new Date(selectedPerson.createdAt).toLocaleString()}</strong></div>{event.formFields.map((field) => { const key = String(field._id); const answer = selectedPerson.answers[key]; return answer === undefined ? null : <div className="detail-line" key={key}><span>{String(field.label)}</span><strong>{Array.isArray(answer) ? answer.join(", ") : answer}</strong></div>; })}</div></section></div>}
    </>}
  </AppShell>;
}
