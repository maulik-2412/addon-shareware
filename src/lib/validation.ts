import { z } from "zod";

const ticketInput = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(250).optional().default(""),
  quantity: z.coerce.number().int().min(1).max(100000),
  remaining: z.coerce.number().int().min(0).optional(),
});

const fieldInput = z.object({
  _id: z.string().optional(),
  label: z.string().trim().min(1).max(80),
  type: z.enum(["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
});

const sectionInput = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  title: z.string().max(100).default(""),
  content: z.string().max(3000).default(""),
  items: z.array(z.string().max(250)).max(30).default([]),
});

export const eventInput = z.object({
  name: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(80),
  eventDate: z.string().date(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  venue: z.string().trim().min(2).max(250),
  mode: z.enum(["in-person", "online"]),
  organizerName: z.string().max(120).optional().default(""),
  organizerEmail: z.string().email().or(z.literal("")).optional().default(""),
  organizerPhone: z.string().max(30).optional().default(""),
  bannerUrl: z.string().max(500).optional().default(""),
  logoUrl: z.string().max(500).optional().default(""),
  status: z.enum(["draft", "published", "cancelled"]).optional().default("draft"),
  registrationOpen: z.boolean().optional().default(true),
  registrationStart: z.string().optional().default(""),
  registrationEnd: z.string().optional().default(""),
  maxRegistrations: z.coerce.number().int().min(1).max(100000),
  tickets: z.array(ticketInput).min(1).max(20),
  formFields: z.array(fieldInput).min(1).max(30),
  sections: z.array(sectionInput).max(20).default([]),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
}).refine((value) => value.endTime > value.startTime, {
  path: ["endTime"],
  message: "End time must be after start time.",
}).refine((value) => value.tickets.reduce((total, ticket) => total + ticket.quantity, 0) >= value.maxRegistrations, {
  path: ["maxRegistrations"],
  message: "Ticket capacity must cover the event registration limit.",
});

export const registrationInput = z.object({
  ticketId: z.string().min(1),
  answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
});

export const organizationSignupInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(30),
  password: z.string().min(8).max(100),
  logoUrl: z.string().max(500).optional().default(""),
  description: z.string().max(1000).optional().default(""),
});
