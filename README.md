# JetGlow Orbit Condition Maintenance

Phase 1 internal MVP for documenting aircraft condition before, during, and after JetGlow service visits, then generating a branded client condition report.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase Auth and Storage
- PostgreSQL
- Prisma
- `@react-pdf/renderer` for PDF condition reports

## Phase 1 Features

- Login/logout through Supabase Auth
- Google sign-in through Supabase Auth with admin approval for unknown users
- Role-aware access for Admin, Technician, and Client Viewer users
- Actionable Admin/Technician dashboard with clickable metrics, quick actions, approval queues, scheduled visits, in-progress work, recommendations, and upcoming services
- Clickable Service Updates workflow with due-soon filters and Propose Service Visit actions
- Client management with aircraft assignments and service history
- Aircraft profiles with program type, coating status, service dates, condition history, and Jobber placeholders
- Aircraft type/manufacturer/model lookup dropdowns powered by the `aircraft_models` CSV import table
- Active Non-Program aircraft/customer workflow with rule-based Recommended Next Service dates
- Primary aircraft profile images shown as thumbnails across aircraft, service visit, and client portal views
- Reusable `AircraftTitleHeader` component for consistent aircraft thumbnails beside aircraft-specific page/card titles
- Service visit workflow with services performed, status, notes, condition scores, photo uploads, and report download
- Safe service visit management controls for canceling, archiving, and soft-deleting mistaken or duplicate visits
- 1-10 condition scoring for all required categories; condition scores and scoring notes are always client-facing
- Supporting photo uploads directly under each condition scoring category
- Supabase Storage photo uploads for service visits
- Recommendations tied to aircraft and optional service visits
- Branded PDF report generation for completed visits
- Read-only client portal for aircraft, completed reports, condition history, recommendations, and PDF downloads
- Client portal upcoming recommended services are scoped to the viewer's assigned client and are read-only.

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env.local
```

3. Start a local Supabase project or create a hosted Supabase project.

4. Set `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.

### Database Environment Variables

JetGlow Orbit requires two PostgreSQL connection strings:

- `DATABASE_URL`: used by the Prisma Client and app runtime.
- `DIRECT_URL`: used by Prisma migrations and `prisma db push` when connecting directly to Supabase Postgres.

For local development, add both values to `.env.local` along with the Supabase Auth and Storage variables. Do not commit `.env.local` or any file containing real secrets.

When running Prisma commands locally, make sure the shell running the command has the same values available. If your local Prisma command does not read `.env.local` automatically, either export the variables before running the command or keep an uncommitted local `.env` with the same database values.

In Vercel production, add both `DATABASE_URL` and `DIRECT_URL` in:

```text
Vercel Project Settings -> Environment Variables
```

Use the appropriate Supabase connection strings for the environment. Keep production, preview, and local database credentials separate when possible.

Troubleshooting:

- If `npm run db:push` fails with `DIRECT_URL` missing, check `.env.local`, your shell exports, or your hosting environment variables.
- If `npm run db:seed` fails with `DATABASE_URL` missing, check `.env.local`, your shell exports, or your hosting environment variables.

5. Create the storage bucket:

```text
service-visit-photos
```

For a private production bucket, replace public URL usage with signed URLs in `app/api/photos/upload/route.ts`, `lib/aircraft-image.ts`, `lib/report-data.ts`, and `lib/report-pdf.tsx`. The code includes TODO comments where signed URL hydration should happen.

6. Push the database schema and seed demo data:

```bash
npm run db:push
npm run db:seed
```

7. Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Supabase Setup Notes

Create Supabase Auth users whose emails match rows in the `User` table. The seed creates these application users:

- `admin@jetglow.example` with role `ADMIN`
- `tech@jetglow.example` with role `TECHNICIAN`
- `client@demo-flight.example` with role `CLIENT_VIEWER`

Set passwords for those users in Supabase Auth. The app maps the authenticated Supabase email to the local `User` row for authorization.

### Google Login

Enable Google as an OAuth provider in Supabase Auth, then add these redirect URLs in Supabase:

- `http://localhost:3000/auth/callback`
- `http://localhost:3001/auth/callback` if port 3000 is occupied locally
- Your production URL, for example `https://your-domain.com/auth/callback`

Google users are matched to local app users by email. If a Google-authenticated email does not exist in the `User` table yet, the app creates a `PENDING_APPROVAL` user and blocks access to JetGlow data with this message:

```text
Your JetGlow account is pending approval. Please contact an administrator for access.
```

An Admin must open `/users` and assign one of these roles before the user can access the app:

- `ADMIN`
- `TECHNICIAN`
- `CLIENT_VIEWER`

Client viewers should also be assigned to a client so portal data stays scoped to their aircraft and reports.

## Client Data Access Controls

- Client viewers can only access `/client-portal`.
- Client viewers are scoped by their assigned `clientId`.
- Client viewers only see completed/report-sent visits, all condition scores/scoring notes for their own aircraft reports, client-visible photos, client-visible recommendations, and PDFs for their own client.
- Internal-only visibility does not apply to condition scoring categories. Internal-only controls remain available for service photos, recommendations, and internal service/planning notes.
- Photos uploaded under a condition scoring category are client-facing by default and are stored as score-specific supporting photos. General service visit photo uploads still exist separately and can still be marked client-visible or internal.
- Pending users cannot access app data, reports, photo uploads, admin pages, or the client portal.
- Admins can suspend access from `/users` by assigning `PENDING_APPROVAL`.
- Phase 1 still uses public Supabase Storage URLs for simple demos. Before real customer launch, move service photos to a private bucket and serve them through signed URLs.
- Aircraft profile images are uploaded from aircraft create/edit screens and shown in aircraft lists, aircraft detail pages, service visit headers, and the client portal. They currently follow the same Phase 1 public URL approach and should move to private bucket signed URLs before real customer launch.
- Aircraft-specific page headers and cards should use `components/AircraftTitleHeader.tsx` so the tail number, make/model, client, status/program badge, and thumbnail stay consistent across aircraft, service visits, calendar, reports, recommendations, and the client portal.
- Aircraft image fields are stored on `Aircraft` as `aircraftImageUrl`, `aircraftImagePath`, and `aircraftImageUploadedAt`. Phase 1 uses `SUPABASE_AIRCRAFT_IMAGE_BUCKET` if set, otherwise `SUPABASE_STORAGE_BUCKET`. Local demo uploads are persisted under `public/demo-uploads/aircraft-profile-images`.

See `PHASE_1_STATUS.md` for the current security status and production requirements.

## Aircraft Model Lookup CSV

JetGlow Orbit includes a suggestion-only aircraft model database loaded from `prisma/data/controller_aircraft_clean_jetglow.csv`.

Lookup table:

- `aircraft_models.id`
- `aircraft_models.manufacturer`
- `aircraft_models.model`
- `aircraft_models.aircraft_type`
- `aircraft_models.source_url`
- `aircraft_models.created_at`
- `aircraft_models.updated_at`

Aircraft create/edit forms use dependent dropdowns:

1. Aircraft Type
2. Manufacturer filtered by aircraft type
3. Model filtered by aircraft type and manufacturer

Supported aircraft types:

- Single Engine
- Twin Engine
- Turboprop
- Jet
- Helicopter

The lookup table is not a required foreign key. Aircraft records continue to store plain text values. The selected manufacturer is saved to the existing `Aircraft.make` field for compatibility and also to `Aircraft.manufacturer`; aircraft type is saved to `Aircraft.aircraftType`; model is saved to `Aircraft.model`.

Manual override options are available:

- `Manufacturer not listed`
- `Model not listed`

Admin users can refresh the lookup table later at `/aircraft-models` by uploading a replacement CSV with these columns:

```text
manufacturer,model,aircraft_type,source_url
```

## Customer Relationship And Recommended Next Service Logic

JetGlow clients are treated as ongoing customer relationships. Program enrollment is optional; an aircraft can remain `Active Non-Program` indefinitely and still receive recurring service visits, condition reports, recommendations, and future proposed visits.

Aircraft relationship fields:

- `clientRelationshipType`: Active Non-Program, Program Enrolled, Prospect, Inactive, Archived
- `programType`: NONE, ORBIT, MAINTAIN, RESET, ARMOR, CLARITY
- `usageProfile`: Low Use, Standard, High Use, Charter, Flight Department, EMS, Utility, Outdoor Stored
- `hangarStatus`: Hangared, Outdoor, Mixed, Unknown
- `recommendedServiceIntervalDays`
- `recommendedServiceType`
- `nextRecommendedServiceDate`
- `nextServiceCalculationSource`: AIRCRAFT_ROTATION, SERVICE_CATEGORY_SUGGESTION, MANUAL_OVERRIDE, or program-specific source labels
- `nextServiceOverrideEnabled`
- `nextServiceOverrideReason`
- `aircraftRotationIntervalDays`
- `aircraftRotationSuggestedDate`
- `serviceCategorySuggestedIntervalDays`
- `serviceCategorySuggestedDate`

Service visit classification fields:

- `serviceVisitType`: Individual Service, Program Visit, Follow-Up Service, Inspection Only, Warranty / Touch-Up
- `serviceCategory`: Exterior Wash, Interior Refresh, Full Interior Detail, Full Exterior Detail, Paint Decontamination, Paint Correction / Polish, Ceramic Coating, Brightwork Polishing, Window Cleaning, Window Restoration / Clarity, Gear Well Cleaning, De-Ice Boot Care, Pre-Sale Detail, Post-Trip Cleanup, Condition Inspection Only, Custom Service

Recommended Next Service uses this priority order:

1. Manual override/custom date selected by Admin/Technician.
2. Aircraft/program rotation.
3. Service category suggestion only when staff explicitly selects it.
4. If aircraft rotation cannot be calculated, staff must choose a custom date or leave follow-up uncreated.

Aircraft/program rotation is the primary recommendation. Service category timing is a secondary suggestion shown on the Complete Service screen, but it does not auto-apply or override aircraft rotation.

When staff complete a service visit, Orbit:

1. Marks the visit completed and keeps it in the aircraft service history.
2. Updates `Aircraft.lastServiceDate`.
3. Shows `Aircraft Rotation: [interval days] - [calculated date]`.
4. Shows `Service-Specific Suggestion: [interval days] - [calculated date]` when the service category has a suggestion.
5. Lets staff choose `Use Aircraft Rotation`, `Use Service Suggestion`, or `Choose Custom Date`.
6. Sets `Aircraft.nextRecommendedServiceDate`, `Aircraft.recommendedServiceIntervalDays`, `Aircraft.recommendedServiceType`, and calculation-source fields from the selected option.
7. Generates the normal JetGlow condition report record.
8. Lets Admin/Technician create a client-visible follow-up recommendation by default, with optional internal notes and overrideable date/type/priority.

Current aircraft/program rotation rules:

- ORBIT: 30 days.
- MAINTAIN: 90 days for all aircraft types.
- ARMOR: 180 days.
- RESET: 365 days.
- CLARITY: 180 days.
- Non-program Single Engine: 180 days standard/hangared, 90 days high-use or outdoor.
- Non-program Twin Engine: 180 days standard/hangared, 90 days high-use, charter, business, or flight department.
- Non-program Turboprop: 180 days standard/hangared, charter, business, or flight department; 90 days high-use.
- Non-program Jet: 180 days standard/hangared, 90 days high-use, 60 days charter, business, or flight department.
- Non-program Helicopter: 180 days standard/hangared, 90 days high-use, EMS, utility, outdoor, or commercial.

Current service-specific suggestions:

- Exterior Wash: 30 days.
- Interior Refresh: 60 days.
- Full Interior Detail, Full Exterior Detail, Paint Decontamination, Paint Correction / Polish, Ceramic Coating, Window Restoration / CLARITY: 365 days.
- Brightwork Polishing, Gear Well Cleaning, De-Ice Boot Care: 90 days.
- Window Cleaning: 30 days.
- Pre-Sale Detail, Post-Trip Cleanup, Condition Inspection Only, and Custom Service require staff selection/manual date if used for follow-up.

Client-facing language uses `Recommended Next Service` and the wording:

```text
Based on the aircraft condition and the service performed, JetGlow recommends the next appearance maintenance visit by [date].
```

## Service Visit Approval And Scheduling Workflow

The Phase 1 workflow separates proposed service, client approval, scheduling, and field work:

1. Open an aircraft profile.
2. Click `Propose Service Visit`.
3. Create a proposed visit with service date, start/end time, location, services planned, assigned technician/team, client-facing notes, internal notes, and client email.
4. Orbit creates a tentative internal `CalendarEvent`, prepares the `JetGlow Proposed Service Confirmation` PDF, and can email the client when email delivery is configured.
5. The visit remains `PENDING_CLIENT_APPROVAL`; condition scoring, photo upload, recommendations, completion, and the final condition report stay locked.
6. The client sees `Service Approval Needed` in `/client-portal` and can approve the service/date or request a change.
7. Client approval records `approvedByUserId` and `approvedAt`, moves the visit to `SCHEDULED`, and confirms the calendar event.
8. Client change requests record the requester, timestamp, and message, then move the visit to `CHANGE_REQUESTED` for JetGlow review/resubmission.
9. When the technician is physically ready to begin an approved scheduled visit, open it and click `Start Service`.
10. The visit becomes `IN_PROGRESS`, records `actualStartedAt`, unlocks condition documentation, and later generates the final `JetGlow Aircraft Condition Maintenance Report`.

Email delivery is optional in Phase 1. If `EMAIL_PROVIDER`/`RESEND_API_KEY` are not configured, the proposed-service PDF remains downloadable and the app records that the approval email was not sent.

## Condition Scoring Wizard

Technician condition documentation uses a one-task-at-a-time wizard on the service visit detail page.

Condition scoring is optimized for iPhone field use. Each screen asks the technician to complete only one task: guidance, score, condition checkboxes, notes, photos, recommended action, or review. This keeps scrolling minimal and allows technicians to move through the aircraft with large tap targets and a simple Next-based workflow.

- The service visit page shows `Condition Scoring: X of 11 categories completed`.
- Staff click `Start Condition Scoring` or `Continue Condition Scoring`.
- Each category has seven micro-steps: guidance, score, condition checkboxes, notes, photos, recommended action, and category review.
- The Score screen shows only large 1-10 buttons and N/A.
- The Condition Checkboxes screen shows large selectable chips for observed findings. Technicians can select multiple client-facing checklist items, see common options first, and use `Show More Options` for longer lists.
- The Notes screen shows only one client-facing notes field.
- The Photos screen shows only score-specific supporting photo upload and thumbnails for that category.
- The Recommended Action screen uses large choice buttons with an optional custom recommended action field.
- `Previous`, `Save Progress`, and `Next` actions are large, mobile-friendly controls fixed at the bottom of the wizard card.
- `Next` saves the current micro-step before moving forward.
- `Save Progress` saves the current micro-step without advancing.
- Categories can be marked `Not Applicable`; N/A categories do not require a score and appear as `N/A` in final review, the client portal, and the PDF report.
- The final review step summarizes every category, score or N/A status, selected checklist items, notes, recommended action, and uploaded photo count. Technicians can edit any category from final review.
- Condition scores and score notes are always client-facing. Internal-only controls still exist for general photos, recommendations, and internal service notes where appropriate.
- Supporting photos uploaded under a condition score remain client-facing by default and stay tied to the ConditionScore, ServiceVisit, and Aircraft records.

### Pre/Post Inspection Reports

Each service visit supports two separate condition scoring lanes:

- `Pre-Inspection Condition Report` documents the aircraft before JetGlow service begins.
- `Post-Inspection Condition Report` documents the aircraft after JetGlow service is completed.
- Pre and post scores use the same scoring wizard and categories, but save as separate `ConditionScore` records by `inspectionPhase`.
- Score-specific photos stay tied to the score they were uploaded under, so pre-inspection photos remain with the pre report and post-inspection photos remain with the post report.
- PDF downloads support `?phase=pre` and `?phase=post`. Existing report links default to the post-inspection report.

## Recommendation Types

JetGlow Orbit separates report language from formal follow-up work so the Recommendations page stays clean.

- `Condition Recommended Actions` are selected or entered during condition scoring. They are tied to a specific `ConditionScore` category, are client-facing by default, and appear under that category in condition reports. They do not automatically create open `Recommendation` records.
- `Formal Follow-Up Recommendations` are created only when staff checks `Create Follow-Up Recommendation` while completing a service visit. These create actual `Recommendation` records and appear on the Recommendations page and in Service Updates when they have due dates.
- `Aircraft Recommended Next Service` comes from `Aircraft.nextRecommendedServiceDate` and `Aircraft.recommendedServiceType`. It displays as an aircraft-level service reminder/update, but it is not the same thing as an open `Recommendation` record unless staff creates one.

On the Complete Service screen, JetGlow shows a summary of condition-level recommended actions from scoring so staff can decide whether to create one clean formal follow-up recommendation with a service type, follow-up date, priority, client-facing summary, internal notes, and client-visible setting.

## Mobile Field Experience

JetGlow Orbit remains a Next.js web app, but the staff experience is now mobile-first below the 768px breakpoint.

- iPhone layout uses a mobile app shell with a compact JetGlow top bar and safe-area-aware bottom navigation.
- Staff bottom tabs are `Dashboard`, `Aircraft`, `Visits`, `Calendar`, and `More`.
- Client Viewer bottom tabs are focused on portal access: `Portal`, `Aircraft`, `Reports`, `Recs`, and `More`.
- The `More` menu exposes secondary routes such as Clients, Recommendations, Reports, Users, Aircraft Models, and Sign Out based on role.
- Desktop/tablet layouts keep the existing wider navigation and page structure.
- Form fields use 16px text and larger vertical padding on mobile to avoid iPhone zoom and improve tap comfort.
- Primary mobile actions use large tap targets and safe-area spacing so controls are not hidden behind the iPhone home indicator.
- Service visit detail pages surface field actions near the top: Start Service, Continue Scoring, Upload Photos, Complete Visit, and View Report/Proposal where applicable.
- The condition scoring wizard is one task per step inside each category, with sticky mobile actions and category-specific supporting photo upload.
- General service photos remain separate from condition-score supporting photos; mobile upload inputs support direct camera capture where the browser allows it.
- Lists remain card-based at mobile widths. Desktop table/card density is preserved for larger screens.
- PWA metadata includes a web manifest, theme color, viewport-fit cover, and Apple mobile web app capability for home-screen use.

## Service Updates

- The dashboard `Service updates` metric and Service Updates panel link to `/recommendations?filter=upcoming`.
- The staff navigation includes `Service Updates`, which opens the same filtered worklist.
- Phase 1 defines upcoming as aircraft `nextRecommendedServiceDate` due today through the next 30 days, plus open recommendations due today through the next 30 days.
- Staff filters include Upcoming, Overdue, Due in 7 days, Due in 30 days, and All open recommendations.
- Each upcoming row shows the aircraft thumbnail/title, client, program, last service date, due date, recommended service type, priority/status, and recommendation summary when available.
- Admin and Technician users can click `Propose Service Visit` from the upcoming list or aircraft detail due-soon card. This opens `/service-visits/new?aircraftId={aircraftId}` and keeps the existing `PENDING_CLIENT_APPROVAL` scheduling workflow.
- Client Viewer users see only assigned-client upcoming services in `/client-portal`. They cannot propose service directly; the portal provides a lightweight `Request Scheduling` mail link.

## Actionable Dashboard

Admin and Technician users use `/dashboard` as the staff command center. Client Viewer users are redirected to `/client-portal`, and Pending Approval users are redirected to `/pending-approval`.

Clickable metric cards:

- `Total aircraft` -> `/aircraft`
- `Active service visits` -> `/service-visits?filter=active`
- `Pending client approvals` -> `/service-visits?filter=pending-client-approval`
- `Change requested` -> `/service-visits?filter=change-requested`
- `Scheduled visits` -> `/service-visits?filter=scheduled`
- `In progress visits` -> `/service-visits?filter=in-progress`
- `Completed reports` -> `/reports`
- `Open recommendations` -> `/recommendations?filter=open`
- `Service updates` -> `/recommendations?filter=upcoming`
- `Overdue services` -> `/recommendations?filter=overdue`

Quick actions:

- Add Aircraft
- Add Client
- Propose Service Visit
- View Calendar
- Service Updates
- Open Recommendations
- Reports

Dashboard work panels:

- Service Approvals Needed
- Scheduled Visits
- In Progress Visits
- Service Updates
- Open Recommendations

Supported service visit filters:

- `/service-visits?filter=active`
- `/service-visits?filter=pending-client-approval`
- `/service-visits?filter=change-requested`
- `/service-visits?filter=scheduled`
- `/service-visits?filter=in-progress`
- `/service-visits?filter=completed`
- `/service-visits?filter=canceled`
- `/service-visits?filter=archived`
- `/service-visits?filter=deleted` for Admin users

Supported recommendation filters:

- `/recommendations?filter=open`
- `/recommendations?filter=upcoming`
- `/recommendations?filter=overdue`
- `/recommendations?filter=due-7`
- `/recommendations?filter=due-30`
- `/recommendations?filter=completed`

## Service Visit Cancel, Archive, And Delete

Service visits can carry approvals, calendar events, photos, recommendations, and reports, so Phase 1 avoids easy destructive deletion.

- `Cancel Visit` is for real visits that will not happen. It changes the visit to `CANCELED`, records `canceledAt`, `canceledByUserId`, and `cancellationReason`, preserves all related records, and marks the related calendar event as canceled.
- `Archive Visit` is for reducing clutter while preserving history. It records `archivedAt` and `archivedByUserId`, keeps related records in place, and hides the visit from default service visit/calendar/report/dashboard/client portal views.
- `Delete Visit` is Admin-only and implemented as a soft delete. The Admin must type `DELETE` and provide a deletion reason. The visit records `deletedAt`, `deletedByUserId`, and `deletionReason`, related records are preserved, and normal lists/client views hide the visit.

Admin users can cancel, archive, and soft-delete. Technician users can cancel or archive but cannot delete. Client Viewer and Pending Approval users never see these controls.

Default `/service-visits` and `/calendar` views hide archived and deleted visits. Admin/Technician users can use the list filters to review canceled or archived visits; Admin users can also review soft-deleted visits.

Recommended Phase 1 storage policy:

- Allow authenticated admins/technicians to upload to `service-visit-photos`.
- Keep client access through the app, not direct bucket permissions.
- For hosted production, prefer private buckets and signed URLs.

## Main Routes

- `/dashboard`
- `/clients`
- `/clients/new`
- `/clients/[id]`
- `/clients/[id]/edit`
- `/aircraft`
- `/aircraft/new`
- `/aircraft/[id]`
- `/aircraft/[id]/edit`
- `/aircraft-models`
- `/service-visits`
- `/service-visits/new`
- `/service-visits/[id]`
- `/calendar`
- `/recommendations`
- `/reports`
- `/users`
- `/pending-approval`
- `/client-portal`
- `/api/reports/[id]/pdf`
- `/api/service-visits/[id]/scheduled-confirmation/pdf`
- `/api/photos/upload`

## Database

The Prisma schema defines:

- `User`
- `Client`
- `Aircraft`
- `AircraftModel`
- `ServiceVisit`
- `ConditionScore`
- `Photo`
- `Recommendation`
- `Report`
- `CalendarEvent`

Relationships:

- One client has many aircraft.
- One aircraft has many service visits.
- One service visit has many condition scores.
- One service visit has many photos.
- One condition score can have many supporting photos.
- One aircraft has many recommendations.
- One service visit can generate many report records.

## Jobber Phase 2 Placeholders

No Jobber integration is active in Phase 1. Placeholder fields are included for a future integration:

- `Client.jobberClientId`
- `Aircraft.jobberClientId`
- `ServiceVisit.jobberJobId`
- `ServiceVisit.jobberQuoteId`
- `ServiceVisit.jobberInvoiceId`

Future Jobber sync code should be added around the server actions in the client, aircraft, and service visit route files, plus a dedicated integration service module.

Suggested Phase 2 integration points:

- Client create/update server actions for Jobber client sync
- Aircraft create/update server actions for Jobber custom field or equipment mapping
- Service visit create/complete actions for Jobber job, quote, invoice, and webhook reconciliation
- A dedicated `lib/jobber/` service layer once API credentials and sync rules are finalized

## Commands

```bash
npm run dev
npm run build
npm run typecheck
npm run test
npm run db:generate
npm run db:push
npm run db:seed
```

## Demo Seed Data

The seed includes:

- Client: JetGlow Demo Flight Department
- Aircraft: N123JG, Gulfstream G500
- Aircraft: N456JG, Embraer Phenom 300
- One completed service visit
- One in-progress service visit
- Sample condition scores
- Sample open recommendations
- One report record

## Phase 1 Boundaries

This is intentionally a web MVP, not a native mobile app. The interface is responsive for phones and tablets in a hangar, but offline capture, native camera workflows, Jobber sync, signed client approvals, and advanced report photo layouts are left for later phases.
