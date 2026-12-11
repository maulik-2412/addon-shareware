"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Plus, Ticket, Users } from "lucide-react";
import { apiRequest } from "@/lib/client";

type EventItem = { _id: string; name: string; slug: string; eventDate: string; startTime: string; venue: string; status: string; registrationOpen: boolean; registrationCount: number };
type Registration = { _id: string; attendeeName: string; attendeeEmail: string; ticketName: string; createdAt: string; eventId?: { name: string; slug: string } };
type Stats = { totalEvents: number; activeEvents: number; totalRegistrations: number; upcomingEvents: EventItem[]; pastEvents: EventItem[]; recentRegistrations: Registration[] };

function dateParts(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return { day: String(parsed.getDate()).padStart(2, "0"), month: parsed.toLocaleString("en", { month: "short" }) };
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Stats>("/api/dashboard").then(setStats).catch((reason) => setError(reason.message));
  }, []);

  return (
    <>
      <header className="page-heading"><div><span className="eyebrow">YOUR LITTLE CORNER OF THE INTERNET</span><h1>Good morning.</h1><p>Here&apos;s what&apos;s happening with your events.</p></div><Link href="/events/new" className="button-primary" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Plus size={14} /> Create an event</Link></header>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="stat-grid" aria-label="Event statistics">
        <article className="stat-card"><div className="stat-label">Total events <span className="stat-icon"><CalendarDays /></span></div><strong className="stat-value">{stats?.totalEvents ?? "—"}</strong><div className="stat-foot">Events in your workspace</div></article>
        <article className="stat-card"><div className="stat-label">Active events <span className="stat-icon"><Ticket /></span></div><strong className="stat-value">{stats?.activeEvents ?? "—"}</strong><div className="stat-foot">Published and taking registrations</div></article>
        <article className="stat-card"><div className="stat-label">Registrations <span className="stat-icon"><Users /></span></div><strong className="stat-value">{stats?.totalRegistrations ?? "—"}</strong><div className="stat-foot">People joining your events</div></article>
      </section>
      <div className="dashboard-columns">
        <section className="panel" id="events"><div className="panel-header"><div><h2>Coming up</h2><p>Your next moments to look forward to.</p></div><Link href="/dashboard#events" className="text-link" style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10 }}>All events <ArrowRight size={13} /></Link></div>
          {stats?.upcomingEvents.length ? <div className="event-list">{stats.upcomingEvents.map((event) => {
            const date = dateParts(event.eventDate);
            return <Link className="event-row" href={`/events/${event._id}`} key={event._id}><span className="event-date-block"><b>{date.day}</b><small>{date.month}</small></span><span className="event-row-main"><strong>{event.name}</strong><small>{event.startTime} · {event.venue}</small></span><span className={`status-pill ${event.status !== "published" ? "draft" : !event.registrationOpen ? "closed" : ""}`}>{event.status === "published" ? event.registrationOpen ? "Live" : "Closed" : "Draft"}</span></Link>;
          })}</div> : <div className="empty-state"><strong>Your calendar is looking roomy.</strong>{stats ? "Create your first event and invite your people." : "Loading your events…" }<div style={{ marginTop: 15 }}><Link href="/events/new" className="button-outline"><Plus size={13} /> Create your first event</Link></div></div>}
        </section>
        <section className="panel"><div className="panel-header"><div><h2>Recent registrations</h2><p>A warm welcome starts here.</p></div><Users size={16} color="#969b91" /></div>
          <div className="panel-body">{stats?.recentRegistrations.length ? stats.recentRegistrations.map((person) => <div className="registration-row" key={person._id}><span className="person-badge">{person.attendeeName.slice(0, 1).toUpperCase()}</span><span className="registration-person"><strong>{person.attendeeName}</strong><small>{person.eventId?.name || person.attendeeEmail}</small></span><small style={{ color: "#92968e", fontSize: 9 }}>{new Date(person.createdAt).toLocaleDateString()}</small></div>) : <div className="empty-state"><strong>No guests just yet.</strong>When someone registers, you&apos;ll find them here.</div>}</div>
        </section>
      </div>
      <section className="panel" style={{ marginTop: 17 }}>
        <div className="panel-header"><div><h2>Past events</h2><p>A little look back at the moments you made.</p></div><CalendarDays size={16} color="#969b91" /></div>
        {stats?.pastEvents.length ? <div className="event-list">{stats.pastEvents.map((event) => {
          const date = dateParts(event.eventDate);
          return <Link className="event-row" href={`/events/${event._id}`} key={event._id}><span className="event-date-block"><b>{date.day}</b><small>{date.month}</small></span><span className="event-row-main"><strong>{event.name}</strong><small>{event.registrationCount} registrations · {event.venue}</small></span><span className={`status-pill ${event.status !== "published" ? "draft" : "closed"}`}>{event.status === "cancelled" ? "Cancelled" : "Past"}</span></Link>;
        })}</div> : <div className="empty-state">Your past gatherings will show up here.</div>}
      </section>
    </>
  );
}
