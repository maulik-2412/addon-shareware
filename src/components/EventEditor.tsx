"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Plus, Trash2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import { apiRequest, uploadImage } from "@/lib/client";

type Ticket = { _id?: string; localId: string; name: string; description: string; quantity: number; remaining?: number };
type FormField = { _id?: string; localId: string; label: string; type: string; required: boolean; options: string[] };
type PageSection = { id: string; type: string; title: string; content: string; items: string[] };
type EventDraft = {
  name: string; slug: string; description: string; category: string; eventDate: string; startTime: string; endTime: string;
  venue: string; mode: "in-person" | "online"; organizerName: string; organizerEmail: string; organizerPhone: string;
  bannerUrl: string; logoUrl: string; status: "draft" | "published" | "cancelled"; registrationOpen: boolean;
  registrationStart: string; registrationEnd: string; maxRegistrations: number; tickets: Ticket[]; formFields: FormField[];
  sections: PageSection[]; theme: { primaryColor: string; backgroundColor: string };
};

let idSequence = 0;
const makeId = () => `item-${++idSequence}`;
const blankDraft = (): EventDraft => ({
  name: "", slug: "", description: "", category: "Community", eventDate: "", startTime: "10:00", endTime: "16:00",
  venue: "", mode: "in-person", organizerName: "", organizerEmail: "", organizerPhone: "", bannerUrl: "", logoUrl: "",
  status: "draft", registrationOpen: true, registrationStart: "", registrationEnd: "", maxRegistrations: 100,
  tickets: [{ localId: "ticket-general", name: "General admission", description: "Your all-access pass", quantity: 100 }],
  formFields: [
    { localId: "field-name", label: "Full name", type: "text", required: true, options: [] },
    { localId: "field-email", label: "Email address", type: "email", required: true, options: [] },
    { localId: "field-phone", label: "Phone number", type: "phone", required: false, options: [] },
  ],
  sections: [
    { id: "section-about", type: "about", title: "About the event", content: "", items: [] },
    { id: "section-highlights", type: "highlights", title: "What to expect", content: "", items: ["Good conversations", "A fresh perspective", "Time well spent"] },
    { id: "section-schedule", type: "schedule", title: "A look at the day", content: "", items: ["10:00 AM · Doors open", "11:00 AM · The main event", "04:00 PM · See you next time"] },
  ],
  theme: { primaryColor: "#c85b3f", backgroundColor: "#f8f6f1" },
});

const sectionTypes = [
  ["about", "About the event"], ["schedule", "Event schedule"], ["speakers", "Speakers / guests"],
  ["sponsors", "Sponsors"], ["venue", "Venue details"], ["faqs", "FAQs"], ["contact", "Contact information"], ["highlights", "Highlights"],
];
const fieldTypes = ["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"];
const steps = ["Details", "Landing page", "Registration", "Review & publish"];

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function asDraft(event: Record<string, unknown>): EventDraft {
  const draft = blankDraft();
  return {
    ...draft,
    ...event,
    tickets: ((event.tickets as Array<Record<string, unknown>>) ?? draft.tickets).map((ticket) => ({
      ...ticket, localId: String(ticket._id ?? makeId()), quantity: Number(ticket.quantity), remaining: Number(ticket.remaining),
    })) as Ticket[],
    formFields: ((event.formFields as Array<Record<string, unknown>>) ?? draft.formFields).map((field) => ({
      ...field, localId: String(field._id ?? makeId()), options: (field.options as string[]) ?? [],
    })) as FormField[],
    sections: ((event.sections as PageSection[]) ?? draft.sections).map((section) => ({ ...section, items: section.items ?? [] })),
    theme: (event.theme as EventDraft["theme"]) ?? draft.theme,
  } as EventDraft;
}

export default function EventEditor({ eventId }: { eventId?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<EventDraft>(blankDraft);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState(eventId ?? "");
  const [preview, setPreview] = useState(false);
  const totalTickets = useMemo(() => draft.tickets.reduce((sum, ticket) => sum + Number(ticket.quantity || 0), 0), [draft.tickets]);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<{ event: Record<string, unknown> }>(`/api/events/${eventId}`)
      .then(({ event }) => setDraft(asDraft(event)))
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [eventId]);

  function set<K extends keyof EventDraft>(key: K, value: EventDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateName(name: string) {
    setDraft((current) => ({
      ...current,
      name,
      slug: eventId && current.slug ? current.slug : slugify(name),
    }));
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>, key: "bannerUrl" | "logoUrl") {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      set(key, await uploadImage(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed.");
    }
  }

  function addSection(type: string) {
    const title = sectionTypes.find(([value]) => value === type)?.[1] ?? "New section";
    set("sections", [...draft.sections, { id: makeId(), type, title, content: "", items: [] }]);
  }

  function updateSection(id: string, patch: Partial<PageSection>) {
    set("sections", draft.sections.map((section) => section.id === id ? { ...section, ...patch } : section));
  }

  function moveSection(index: number, offset: number) {
    const next = [...draft.sections];
    const target = index + offset;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("sections", next);
  }

  async function save(status = draft.status) {
    setError("");
    setBusy(true);
    try {
      const payload = {
        ...draft,
        status,
        name: draft.name.trim(),
        slug: draft.slug || slugify(draft.name),
        tickets: draft.tickets.map((ticket) => ({ _id: ticket._id, name: ticket.name, description: ticket.description, quantity: ticket.quantity, remaining: ticket.remaining })),
        formFields: draft.formFields.map((formField) => ({ _id: formField._id, label: formField.label, type: formField.type, required: formField.required, options: formField.options })),
      };
      const result = await apiRequest<{ event: { _id: string } }>(savedId
        ? `/api/events/${savedId}`
        : "/api/events", {
        method: savedId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setSavedId(result.event._id);
      setDraft((current) => ({ ...current, status }));
      router.push(`/events/${result.event._id}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Please review your event details.");
    } finally {
      setBusy(false);
    }
  }

  const field = (label: string, content: React.ReactNode, full = false) => <div className={`form-field ${full ? "full" : ""}`}><label>{label}</label>{content}</div>;
  const text = (value: string, onChange: (value: string) => void, placeholder = "", type = "text") => <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />;

  return <AppShell>
    <header className="page-heading"><div><span className="eyebrow">{eventId ? "TUNE THE DETAILS" : "MAKE SOMETHING TOGETHER"}</span><h1>{eventId ? "Edit your event" : "Let's make an event."}</h1><p>A few thoughtful details, and you&apos;re ready to invite your people.</p></div><Link href="/dashboard" className="button-outline"><ArrowLeft size={13} /> Back to overview</Link></header>
    {loading ? <div className="panel empty-state">Loading your event…</div> : <>
      <nav className="stepper" aria-label="Event setup steps">{steps.map((label, index) => <button key={label} type="button" className={`stepper-item ${step === index ? "active" : ""}`} onClick={() => setStep(index)}><span>{index + 1}</span><label>{label}</label></button>)}</nav>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="editor-card">
        {step === 0 && <>
          <h2>Start with the essentials</h2><p>Give people the who, what, when and where.</p>
          <div className="form-grid">
            {field("Event name", text(draft.name, updateName, "A name people will remember"), true)}
            {field("Public event link", <div style={{ display: "flex", alignItems: "center", gap: 7 }}><span className="muted-hint">/event/</span>{text(draft.slug, (slug) => set("slug", slugify(slug)), "your-event-name")}</div>, true)}
            {field("Category", <select value={draft.category} onChange={(e) => set("category", e.target.value)}>{["Community", "Conference", "Workshop", "Networking", "Arts & culture", "Education", "Other"].map((item) => <option key={item}>{item}</option>)}</select>)}
            {field("Event date", text(draft.eventDate, (v) => set("eventDate", v), "", "date"))}
            {field("Start time", text(draft.startTime, (v) => set("startTime", v), "", "time"))}
            {field("End time", text(draft.endTime, (v) => set("endTime", v), "", "time"))}
            {field("Event format", <select value={draft.mode} onChange={(e) => set("mode", e.target.value as EventDraft["mode"])}><option value="in-person">In person</option><option value="online">Online</option></select>)}
            {field(draft.mode === "online" ? "Meeting link / platform" : "Venue", text(draft.venue, (v) => set("venue", v), draft.mode === "online" ? "Your event meeting details" : "Location or venue name"), true)}
            {field("Description", <textarea value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="What makes this gathering special?" maxLength={5000} />, true)}
            {field("Organizer name", text(draft.organizerName, (v) => set("organizerName", v), "Who is hosting?"))}
            {field("Contact email", text(draft.organizerEmail, (v) => set("organizerEmail", v), "hello@example.com", "email"))}
            {field("Contact phone", text(draft.organizerPhone, (v) => set("organizerPhone", v), "+1 (555) 000-0000", "tel"))}
          </div>
        </>}
        {step === 1 && <>
          <h2>Make the page feel like yours</h2><p>Choose your imagery, add the sections that tell your story, and give it a little color.</p>
          <div className="form-grid">
            {field("Event banner image", <><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleUpload(e, "bannerUrl")} /><span className="muted-hint">JPG, PNG or WebP · up to 5 MB</span>{text(draft.bannerUrl, (v) => set("bannerUrl", v), "Or paste an image URL")}</>, true)}
            {field("Event logo image", <><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleUpload(e, "logoUrl")} /><span className="muted-hint">Optional logo for your event page</span>{text(draft.logoUrl, (v) => set("logoUrl", v), "Or paste an image URL")}</>, true)}
            {field("Accent color", <div style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="color" value={draft.theme.primaryColor} onChange={(e) => set("theme", { ...draft.theme, primaryColor: e.target.value })} style={{ width: 42, height: 34, border: 0, background: "transparent" }} />{text(draft.theme.primaryColor, (v) => set("theme", { ...draft.theme, primaryColor: v }), "#c85b3f")}</div>)}
            {field("Page background", <div style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="color" value={draft.theme.backgroundColor} onChange={(e) => set("theme", { ...draft.theme, backgroundColor: e.target.value })} style={{ width: 42, height: 34, border: 0, background: "transparent" }} />{text(draft.theme.backgroundColor, (v) => set("theme", { ...draft.theme, backgroundColor: v }), "#f8f6f1")}</div>)}
          </div>
          <div className="panel-header" style={{ margin: "18px -21px 0", padding: "14px 0" }}><div><h2>Page sections</h2><p>Add, edit and reorder sections for your public page.</p></div></div>
          {draft.sections.map((section, index) => <article className="detail-card" key={section.id} style={{ marginTop: 10 }}>
            <div className="button-row" style={{ justifyContent: "space-between", marginBottom: 10 }}><strong style={{ fontSize: 10, textTransform: "capitalize" }}>{section.type.replace("-", " ")}</strong><div className="button-row"><button type="button" className="icon-button" aria-label="Move section up" onClick={() => moveSection(index, -1)}><ArrowUp size={13} /></button><button type="button" className="icon-button" aria-label="Move section down" onClick={() => moveSection(index, 1)}><ArrowDown size={13} /></button><button type="button" className="icon-button" aria-label="Remove section" onClick={() => set("sections", draft.sections.filter(({ id }) => id !== section.id))}><Trash2 size={13} /></button></div></div>
            <div className="form-grid">{field("Heading", text(section.title, (v) => updateSection(section.id, { title: v }), "Section heading"))}{field(section.type === "schedule" || section.type === "highlights" || section.type === "speakers" || section.type === "sponsors" || section.type === "faqs" ? "Items (one per line)" : "Section text", section.type === "schedule" || section.type === "highlights" || section.type === "speakers" || section.type === "sponsors" || section.type === "faqs" ? <textarea value={section.items.join("\n")} onChange={(e) => updateSection(section.id, { items: e.target.value.split("\n") })} placeholder="Add one item per line" /> : <textarea value={section.content} onChange={(e) => updateSection(section.id, { content: e.target.value })} placeholder="Tell people more…" />)}</div>
          </article>)}
          <div className="button-row" style={{ flexWrap: "wrap", marginTop: 12 }}>{sectionTypes.filter(([type]) => !draft.sections.some((section) => section.type === type)).map(([type, label]) => <button type="button" key={type} className="button-outline" onClick={() => addSection(type)}><Plus size={12} /> {label}</button>)}</div>
          <div className="editor-preview"><div className="preview-banner" style={{ backgroundImage: draft.bannerUrl ? `linear-gradient(#17231b33,#17231b55),url("${draft.bannerUrl}")` : undefined }}><strong>{draft.name || "Your event name"}</strong></div><div className="preview-body"><h3>{draft.sections[0]?.title || "About the event"}</h3><p>{draft.sections[0]?.content || draft.description || "Your event description will appear here."}</p></div></div>
        </>}
        {step === 2 && <>
          <h2>Make registration easy</h2><p>Decide what you need to know about guests and how many spots are available.</p>
          <div className="form-grid">
            {field("Maximum event registrations", text(String(draft.maxRegistrations), (v) => set("maxRegistrations", Number(v)), "100", "number"))}
            {field("Registration opens", text(draft.registrationStart, (v) => set("registrationStart", v), "", "datetime-local"))}
            {field("Registration closes", text(draft.registrationEnd, (v) => set("registrationEnd", v), "", "datetime-local"))}
          </div>
          <div className="panel-header" style={{ margin: "18px -21px 0", padding: "14px 0" }}><div><h2>Ticket categories</h2><p>{totalTickets} total available · {draft.tickets.length} category{draft.tickets.length === 1 ? "" : "ies"}</p></div><button className="button-outline" type="button" onClick={() => set("tickets", [...draft.tickets, { localId: makeId(), name: "", description: "", quantity: 25 }])}><Plus size={12} /> Add category</button></div>
          {draft.tickets.map((ticket) => <div className="item-editor" key={ticket.localId}><input aria-label="Ticket name" value={ticket.name} onChange={(e) => set("tickets", draft.tickets.map((item) => item.localId === ticket.localId ? { ...item, name: e.target.value } : item))} placeholder="Ticket category name" /><input aria-label="Ticket quantity" type="number" min="1" value={ticket.quantity} onChange={(e) => set("tickets", draft.tickets.map((item) => item.localId === ticket.localId ? { ...item, quantity: Number(e.target.value) } : item))} />{draft.tickets.length > 1 && <button type="button" onClick={() => set("tickets", draft.tickets.filter((item) => item.localId !== ticket.localId))}>Remove</button>}</div>)}
          <div className="panel-header" style={{ margin: "18px -21px 0", padding: "14px 0" }}><div><h2>Registration form</h2><p>Add the details you&apos;d like from your guests.</p></div><button className="button-outline" type="button" onClick={() => set("formFields", [...draft.formFields, { localId: makeId(), label: "", type: "text", required: false, options: [] }])}><Plus size={12} /> Add field</button></div>
          {draft.formFields.map((formField) => <div className="item-editor" key={formField.localId}><input aria-label="Field label" value={formField.label} onChange={(e) => set("formFields", draft.formFields.map((item) => item.localId === formField.localId ? { ...item, label: e.target.value } : item))} placeholder="Question / field label" /><select aria-label="Field type" value={formField.type} onChange={(e) => set("formFields", draft.formFields.map((item) => item.localId === formField.localId ? { ...item, type: e.target.value } : item))}>{fieldTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select><label className="muted-hint"><input type="checkbox" checked={formField.required} onChange={(e) => set("formFields", draft.formFields.map((item) => item.localId === formField.localId ? { ...item, required: e.target.checked } : item))} /> Required</label>{["dropdown", "radio", "checkbox"].includes(formField.type) && <input style={{ gridColumn: "1 / -1" }} aria-label="Field options" value={formField.options.join(", ")} onChange={(e) => set("formFields", draft.formFields.map((item) => item.localId === formField.localId ? { ...item, options: e.target.value.split(",").map((option) => option.trim()).filter(Boolean) } : item))} placeholder="Options separated by commas" />}{draft.formFields.length > 2 && <button type="button" onClick={() => set("formFields", draft.formFields.filter((item) => item.localId !== formField.localId))}>Remove</button>}</div>)}
        </>}
        {step === 3 && <>
          <h2>One last look</h2><p>Preview your event page before deciding whether to publish it.</p>
          <div className="button-row" style={{ marginBottom: 14 }}><button type="button" className="button-outline" onClick={() => setPreview(!preview)}><Eye size={14} /> {preview ? "Hide preview" : "Preview page"}</button><span className="muted-hint">Your public link: /event/{draft.slug || "your-event-name"}</span></div>
          <div className="editor-preview"><div className="preview-banner" style={{ backgroundImage: draft.bannerUrl ? `linear-gradient(#17231b33,#17231b55),url("${draft.bannerUrl}")` : undefined }}><strong>{draft.name || "Your event name"}</strong></div><div className="preview-body"><h3>{draft.eventDate || "Your date"} · {draft.venue || "Your venue"}</h3><p>{draft.description || "Your event description will appear here."}</p><p style={{ marginTop: 10 }}>{draft.formFields.length} registration fields · {totalTickets} available tickets</p></div></div>
          <div className="detail-card" style={{ marginTop: 14 }}><h3>Ready when you are</h3><p className="muted-hint">Save as a draft to finish later, or publish now to share the public registration page.</p><div className="detail-line"><span>Event status</span><strong>{draft.status === "published" ? "Published" : "Draft"}</strong></div><div className="detail-line"><span>Registration cutoff</span><strong>{draft.registrationEnd ? new Date(draft.registrationEnd).toLocaleString() : "No cutoff set"}</strong></div></div>
        </>}
      </section>
      <div className="editor-actions"><button type="button" className="button-outline" disabled={step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))}><ArrowLeft size={13} /> Previous</button><div className="button-row">{step < steps.length - 1 ? <button type="button" className="button-primary" onClick={() => setStep((current) => Math.min(steps.length - 1, current + 1))}>Continue</button> : <><button type="button" className="button-outline" disabled={busy} onClick={() => void save("draft")}>{busy ? "Saving…" : "Save as draft"}</button><button type="button" className="button-primary" disabled={busy} onClick={() => void save("published")}>{busy ? "Publishing…" : "Publish event"}</button></>}</div></div>
    </>}
  </AppShell>;
}
