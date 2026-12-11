# Gather — Event Management & Registration

Gather is a full-stack event platform for organizations to publish event pages, collect free registrations, and manage attendees. Next.js App Router and TypeScript power both the responsive UI and the server-side API; Prisma connects the API to PostgreSQL.

## Stack choices

- **Next.js + TypeScript:** one application for the frontend and backend API routes.
- **PostgreSQL + Prisma:** relational tables model organizations, events, tickets, form fields, page sections, and registrations. PostgreSQL `JSONB` stores customizable event themes and submitted dynamic answers.
- **JWT in an HTTP-only cookie + bcrypt:** protects organizer routes and stores passwords as salted hashes.
- **Tailwind CSS and custom CSS:** responsive layout with a small, bespoke component system.
- **Nodemailer:** optional SMTP delivery for registration confirmations.
- **Local file storage:** uploaded organization logos and event banners are saved under `public/uploads`.

## Run locally

Requirements: Node.js 20.9+, npm, and PostgreSQL 14+ (local or hosted).

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to a PostgreSQL connection string, plus a private random `AUTH_SECRET` of at least 32 characters. SMTP values are optional.
2. Install packages and generate the Prisma client:

   ```bash
   npm install
   npm run db:generate
   ```

3. Apply the checked-in migrations and create a migration for any local schema changes:

   ```bash
   npm run db:migrate
   ```

   The initial PostgreSQL schema is tracked in `prisma/migrations`.
4. Start the app:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000), create an organization account, then create and publish an event.

Useful commands:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run db:deploy
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Secret used to sign seven-day session tokens; use a random value of 32+ characters |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | No | Nodemailer SMTP settings for participant confirmation email |

Never commit `.env.local` or production credentials. `.env.example` is safe to share.

## Data model

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : owns
  ORGANIZATION ||--o{ REGISTRATION : receives
  EVENT ||--o{ TICKET_CATEGORY : offers
  EVENT ||--o{ REGISTRATION_FIELD : configures
  EVENT ||--o{ PAGE_SECTION : displays
  EVENT ||--o{ REGISTRATION : collects
  TICKET_CATEGORY o|--o{ REGISTRATION : selected_for
  ORGANIZATION {
    string id PK
    string name
    string email UK
    string passwordHash
  }
  EVENT {
    string id PK
    string organizationId FK
    string slug UK
    string status
    int maxRegistrations
    int registrationCount
    json theme
  }
  TICKET_CATEGORY {
    string id PK
    string eventId FK
    int quantity
    int remaining
  }
  REGISTRATION_FIELD {
    string id PK
    string eventId FK
    string type
    boolean required
    string[] options
  }
  PAGE_SECTION {
    string id PK
    string eventId FK
    int order
  }
  REGISTRATION {
    string id PK
    string eventId FK
    string organizationId FK
    string ticketId FK
    string registrationId UK
    json answers
  }
```

The full Prisma schema is in `prisma/schema.prisma`. Organization-owned API queries are scoped to the authenticated organization ID. Public event lookup uses the unique slug and only returns published events. Registration claims a ticket and increments event capacity inside a PostgreSQL transaction, so either the registration and inventory changes all commit or none do.

## Included features

- Organization sign-up, login, logout, organization logo upload, bcrypt password hashes, HTTP-only cookie sessions.
- Organization-scoped dashboard: event, active-event, and registration totals; upcoming/past events; recent attendees.
- Guided event editor: event details, organizer contact, online/offline location, image upload, banner preview, accent/background colors, landing sections with add/remove/reorder, and pre-publish review.
- Dynamic registration form: short/long text, email, phone, number, dropdown, radio, checkbox, and date fields; required/optional settings and custom options.
- Free ticket categories, per-category quantities, event capacity, and optional registration opening/closing times.
- Readable public event links, published/unpublished and open/closed controls, available-seat count, dynamic public registration form, and confirmation page with a unique registration ID.
- Per-event registration list and category stats; search by name/email/phone; filter by ticket and registration date; participant details; CSV export.
- SMTP registration confirmation when configured.
- Responsive layouts, form validation, loading/error/empty states, and a public event preview.

## Not included / known limitations

- The optional platform-owner admin panel, QR-code tickets, drag-and-drop ordering, multiple templates, charts, and file-upload registration fields are not implemented.
- Upload storage is local and intended for development/single-instance hosting. Use a persistent volume or move the upload handler to S3/Cloudinary for production/serverless deployments.
- SMTP is optional for local use. Without SMTP credentials, registrations still complete and the server logs that delivery was skipped.
- There is no seeded organization account: create one through the sign-up page. Do not use real attendee information in a demo database.
- This assignment implementation does not include account verification, password reset, rate limiting, or an admin moderation workflow.
- The database switch changes the app’s persistence layer but does not automatically import data from an existing MongoDB database.

## Assumptions

- All tickets are free; ticket categories control allocation only.
- An event is publicly discoverable only while its status is `published`. Closing registration does not remove its public event page.
- Each public registration form must contain a name field and an email field (field type or label identifies them) so the platform can issue a confirmation.
- Event capacity must be covered by the sum of ticket category quantities. An organizer cannot reduce an existing ticket quantity below the number already claimed.
- Local image uploads accept JPEG, PNG, and WebP files up to 5 MB.

## Demo walkthrough

1. Sign up as an organization at `/signup`.
2. Use **Create an event** to add details, landing-page sections, fields, and ticket quantities.
3. Review the event and choose **Publish event**.
4. Open the public `/event/<slug>` page and register using the generated form.
5. Return to the event dashboard to view participant details and download CSV.
6. Youtube Demo Video - https://youtu.be/RU5JLalUPQE?si=UIEeNCo5DRdDvdIq
