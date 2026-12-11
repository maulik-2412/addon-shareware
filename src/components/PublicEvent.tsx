"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CalendarDays, Check, MapPin, Users } from "lucide-react";
import { apiRequest } from "@/lib/client";

type PublicField = { _id: string; label: string; type: string; required: boolean; options: string[] };
type PublicTicket = { _id: string; name: string; description: string; quantity: number; remaining: number };
type PublicSection = { id: string; type: string; title: string; content: string; items: string[] };
type PublicEventData = {
  _id: string; name: string; slug: string; description: string; category: string; eventDate: string;
  startTime: string; endTime: string; venue: string; mode: string; organizerName: string; organizerEmail: string;
  bannerUrl: string; status: string; registrationOpen: boolean; registrationStart: string; registrationEnd: string;
  maxRegistrations: number; registrationCount: number; tickets: PublicTicket[]; formFields: PublicField[];
  sections: PublicSection[]; theme: { primaryColor: string; backgroundColor: string };
};
type Confirmation = { registrationId: string; eventName: string; ticketName: string };

export default function PublicEvent({ slug }: { slug: string }) {
  const [event, setEvent] = useState<PublicEventData | null>(null);
  const [organizationName, setOrganizationName] = useState("");
  const [selectedTicket, setSelectedTicket] = useState("");
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ event: PublicEventData; organization: { name: string } | null }>(`/api/public/events/${slug}`)
      .then(({ event: data, organization }) => {
        setEvent(data);
        setOrganizationName(organization?.name ?? "");
        setSelectedTicket(data.tickets.find((ticket) => ticket.remaining > 0)?._id ?? "");
      })
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const registrationOpen = useMemo(() => {
    if (!event || !event.registrationOpen || event.status !== "published" || event.registrationCount >= event.maxRegistrations) return false;
    const now = new Date();
    return !(event.registrationStart && now < new Date(event.registrationStart)) &&
      !(event.registrationEnd && now > new Date(event.registrationEnd));
  }, [event]);

  function updateAnswer(id: string, value: string | string[]) {
    setAnswers((current) => ({ ...current, [id]: value }));
  }

  async function submit(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    if (!event) return;
    setError("");
    setBusy(true);
    try {
      const result = await apiRequest<{ registration: Confirmation }>(`/api/public/events/${slug}/register`, {
        method: "POST",
        body: JSON.stringify({ ticketId: selectedTicket, answers }),
      });
      setConfirmation(result.registration);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete your registration.");
    } finally {
      setBusy(false);
    }
  }

  const renderField = (field: PublicField) => {
    const value = answers[field._id];
    const common = { id: field._id, required: field.required, "aria-label": field.label };
    if (field.type === "textarea") return <textarea {...common} value={String(value ?? "")} onChange={(e) => updateAnswer(field._id, e.target.value)} />;
    if (field.type === "dropdown") return <select {...common} value={String(value ?? "")} onChange={(e) => updateAnswer(field._id, e.target.value)}><option value="">Choose one…</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select>;
    if (field.type === "radio" || field.type === "checkbox") return <div style={{ display: "grid", gap: 8, padding: "5px 0" }}>{field.options.map((option) => {
      const checked = Array.isArray(value) ? value.includes(option) : value === option;
      return <label key={option} style={{ display: "flex", gap: 7, alignItems: "center", color: "#686e64", fontSize: 10 }}><input type={field.type} name={field.type === "radio" ? field._id : undefined} required={field.required && field.type === "radio"} checked={checked} onChange={(e) => {
        if (field.type === "radio") updateAnswer(field._id, option);
        else {
          const current = Array.isArray(value) ? value : [];
          updateAnswer(field._id, e.target.checked ? [...current, option] : current.filter((entry) => entry !== option));
        }
      }} />{option}</label>;
    })}</div>;
    const inputType = ["email", "phone", "number", "date"].includes(field.type) ? field.type === "phone" ? "tel" : field.type : "text";
    return <input {...common} type={inputType} value={String(value ?? "")} onChange={(e) => updateAnswer(field._id, e.target.value)} />;
  };

  if (loading) return <main className="public-event"><div className="empty-state">Opening your event page…</div></main>;
  if (!event) return <main className="public-event"><div className="empty-state" style={{ paddingTop: 100 }}><strong>We couldn&apos;t find that event.</strong>{error}<div style={{ marginTop: 15 }}><Link href="/" className="button-outline">Back to Gather</Link></div></div></main>;

  return <main className="public-event" style={{ background: event.theme.backgroundColor }}>
    <header className="public-nav"><Link className="brand" href="/"><span className="brand-mark"><CalendarDays size={15} /></span>gather<span className="brand-period">.</span></Link><span className="public-organizer">Presented by {organizationName || event.organizerName || "the organizer"}</span></header>
    <section className="public-hero" style={{ backgroundImage: event.bannerUrl ? `linear-gradient(0deg,#17231bb8,#17231b38),url("${event.bannerUrl}")` : undefined }}>
      <div className="public-hero-content"><span className="eyebrow">{event.category.toUpperCase()} · YOU&apos;RE INVITED</span><h1>{event.name}</h1><p>{event.description}</p><div className="public-meta"><span><CalendarDays size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />{new Date(`${event.eventDate}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {event.startTime}–{event.endTime}</span><span><MapPin size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />{event.venue}</span><span><Users size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />{Math.max(0, event.maxRegistrations - event.registrationCount)} spots left</span></div></div>
    </section>
    <div className="public-content">
      <div className="public-sections">
        {event.sections.map((section) => <section className="public-section" key={section.id}><h2>{section.title}</h2>{section.content && <p>{section.content}</p>}{section.items.length > 0 && <ul>{section.items.map((item, index) => <li key={`${section.id}-${index}`}>{item}</li>)}</ul>}{section.type === "contact" && event.organizerEmail && <p style={{ marginTop: 8 }}><a href={`mailto:${event.organizerEmail}`} style={{ color: event.theme.primaryColor }}>{event.organizerEmail}</a></p>}</section>)}
        <section className="public-section"><h2>Good to know</h2><p>{event.mode === "online" ? "This is an online gathering." : `Join us at ${event.venue}.`}{event.registrationEnd ? ` Registration closes ${new Date(event.registrationEnd).toLocaleString()}.` : ""}</p></section>
      </div>
      <aside className="register-card">
        {confirmation ? <div className="success-card"><Check size={25} /><h3>You&apos;re on the list!</h3><p>Your spot for <strong>{confirmation.eventName}</strong> is confirmed. We&apos;ve saved your registration details.</p><strong>{confirmation.registrationId}</strong><p>Keep this ID for your records.</p></div> : <>
          <h2>Save your seat</h2><p>Choose your ticket and say hello.</p>
          <form onSubmit={submit}>
            {event.tickets.map((ticket) => <label className="ticket-choice" key={ticket._id}><input type="radio" name="ticket" required checked={selectedTicket === ticket._id} disabled={ticket.remaining < 1} onChange={() => setSelectedTicket(ticket._id)} /><span>{ticket.name}<small>{ticket.description}</small></span><b>{ticket.remaining > 0 ? `${ticket.remaining} left` : "Sold out"}</b></label>)}
            {event.formFields.map((field) => <div className="form-field" key={field._id}><label htmlFor={field._id}>{field.label}{field.required ? " *" : ""}</label>{renderField(field)}</div>)}
            {error && <p className="form-error" role="alert" style={{ marginTop: 13 }}>{error}</p>}
            <button type="submit" className="button button-coral auth-submit" disabled={busy || !registrationOpen || !selectedTicket}>{busy ? "Saving your spot…" : "Register for free"}</button>
            {!registrationOpen && <p className="muted-hint" style={{ marginTop: 10, textAlign: "center" }}>Registration is currently closed.</p>}
            <p className="muted-hint" style={{ marginTop: 10, textAlign: "center" }}>Free to join · We&apos;ll email your confirmation</p>
          </form>
        </>}
      </aside>
    </div>
    <footer style={{ padding: "18px 20px", textAlign: "center", color: "#999d94", fontSize: 9 }}>Made for moments that bring us closer · <Link href="/">Gather</Link></footer>
  </main>;
}
