# JetGlow Orbit Phase 1 Status

## Field Test Readiness Verification - 2026-06-30

Overall status: Partial pass. The MVP is close enough for a controlled internal JetGlow field test with demo/internal data, but it is not production-ready for real client aircraft data until the storage and signed URL limitations are addressed and the approval workflow is re-tested with a fresh proposed visit in the running app.

Verification methods used:

- Live app route checks from the running local app at `http://localhost:3000` using demo Admin, Technician, Client Viewer, and Pending Approval sessions.
- Code inspection of the relevant server actions, API routes, access-control helpers, Prisma schema, and UI components.
- Persisted demo data inspection under `public/demo-uploads/demo-data`.
- PDF route checks for PDF response status/content type.
- Automated tests in `tests/access-control.test.ts`, `tests/upcoming-services.test.ts`, `tests/aircraft-image.test.ts`, and `tests/constants.test.ts`.

### 1. Authentication and Roles - Partial Pass

- Admin login: Passed. Demo Admin login route was verified and protected Admin pages loaded during the live route audit.
- Technician login: Passed. Demo Technician login route was verified.
- Client Viewer login: Passed. Demo Client Viewer login route was verified and `/client-portal` loaded.
- Pending Approval user blocked: Passed. Pending demo user was redirected to `/pending-approval` from `/dashboard` and `/client-portal`.
- Google login unknown user becomes Pending Approval: Passed by code inspection. `lib/auth.ts` creates unknown Supabase-authenticated users with `role: "PENDING_APPROVAL"`. Not live-tested against Google OAuth in this local audit because the demo environment is using local demo auth, not a configured Google OAuth provider.

Files checked: `components/LoginForm.tsx`, `app/auth/callback/route.ts`, `lib/auth.ts`, `app/(dashboard)/pending-approval/page.tsx`.

### 2. Aircraft Thumbnails - Partial Pass

- Upload aircraft profile image: Passed by code inspection and existing persisted demo assets. A fresh browser upload was not repeated during this audit.
- Image persists after save/refresh: Passed by persisted demo data. Local images exist under `public/demo-uploads/aircraft-profile-images/...`, and `lib/aircraft-image.ts` reloads the latest local demo image into `aircraftImageUrl`, `aircraftImagePath`, and `aircraftImageUploadedAt`.
- Thumbnail appears on aircraft list: Passed by live route HTML check for `/aircraft`.
- Thumbnail appears on aircraft detail: Passed by live route HTML check for `/aircraft/demo-g500`.
- Thumbnail appears on service visit pages: Passed by live route HTML check for `/service-visits/serviceVisit-1782779026315`.
- Thumbnail appears in client portal: Passed by live route HTML check for `/client-portal`.

Fields verified on `Aircraft`: `aircraftImageUrl`, `aircraftImagePath`, `aircraftImageUploadedAt`.

Files checked: `prisma/schema.prisma`, `components/AircraftForm.tsx`, `lib/aircraft-image.ts`, `components/AircraftTitleHeader.tsx`, `app/(dashboard)/aircraft/page.tsx`, `app/(dashboard)/aircraft/[id]/page.tsx`, `app/(dashboard)/service-visits/[id]/page.tsx`, `app/(dashboard)/client-portal/page.tsx`.

### 3. Propose Service Visit Workflow - Partial Pass

- Aircraft page has Propose Service Visit button: Passed. `/aircraft/demo-g500` showed the service proposal action.
- New visit starts as `PENDING_CLIENT_APPROVAL`: Passed by code inspection. The create action in `app/(dashboard)/service-visits/new/page.tsx` creates proposed visits with `status: "PENDING_CLIENT_APPROVAL"`.
- `CalendarEvent` is created as tentative: Passed by code inspection. The create action creates a related pending/tentative calendar event.
- Proposed-service PDF route works: Passed. `/api/service-visits/serviceVisit-1782781049120/scheduled-confirmation/pdf` returned `200 application/pdf`.
- Service cannot be started before approval: Passed by code and tests for normal start behavior. `startService` only accepts `SCHEDULED`. A current `CHANGE_REQUESTED` visit showed no normal `Start Service` button.

Known limitation: Admin users can use `Start With Admin Override` with a reason on pending/change-requested visits. That is intentional operational escape-hatch behavior in `app/(dashboard)/service-visits/[id]/page.tsx`, but it should be reviewed before a real client-facing pilot.

Fresh create limitation: A brand-new proposed visit was not created during this audit to avoid mutating the demo data again. The workflow is verified by code, tests, existing persisted visits, and PDF route checks.

### 4. Client Approval Workflow - Partial Pass

- Client sees Service Approval Needed: Partially verified. The client portal code renders pending approval cards, but there was no current persisted `PENDING_CLIENT_APPROVAL` visit at audit time.
- Client can approve: Passed by code inspection and automated access-control tests. Existing persisted demo visits include `approvedByUserId` and `approvedAt`.
- Client can request change with message: Passed. Existing persisted visit `serviceVisit-1782781049120` is `CHANGE_REQUESTED` with `requestedChangeByUserId`, `requestedChangeAt`, and the saved message. Live HTML showed the request message to Admin/Technician and Client Viewer.
- Approval changes visit to `SCHEDULED`: Passed by code inspection and tests. Existing persisted visits have moved past approval into `IN_PROGRESS`, so the intermediate scheduled state was not live-observed in this audit.
- Change request changes visit to `CHANGE_REQUESTED`: Passed with persisted demo data and live route check.
- Start Service only appears/works after `SCHEDULED`: Passed for normal start behavior by code and tests. See Admin override limitation above.

Files checked: `app/(dashboard)/client-portal/page.tsx`, `app/(dashboard)/service-visits/[id]/page.tsx`, `tests/access-control.test.ts`.

### 5. Condition Scoring - Pass

- Condition scores are always client-facing: Passed. `lib/condition-score-policy.ts` and tests force condition scores client-facing.
- No internal-only/client-visible toggle appears in scoring: Passed. `components/ConditionScoreForm.tsx` has score, notes, recommended action, and supporting photo upload only. Live page text still contains `Client-visible` elsewhere for general photos/recommendations, which is expected.
- Scores save and persist after refresh: Passed by persisted demo `conditionScore` data and server action inspection.
- Scores appear in final PDF: Passed by report data/rendering code inspection and final PDF route verification. The PDF response returned `200 application/pdf`.
- Scores appear in client portal: Passed by live client portal HTML check showing completed report condition findings.

Files checked: `components/ConditionScoreForm.tsx`, `app/(dashboard)/service-visits/[id]/page.tsx`, `lib/report-data.ts`, `lib/report-pdf.tsx`, `app/(dashboard)/client-portal/page.tsx`, `tests/access-control.test.ts`.

### 6. Condition Score Supporting Photos - Partial Pass

- Photo can be uploaded under each scoring category: Passed for UI and API support. Each saved condition score category renders a supporting photo upload area. Not every category has a demo uploaded photo.
- Photo persists after refresh: Passed by persisted demo photo data. `public/demo-uploads/demo-data/photo.json` contains a condition-score photo tied to `score-phenom-brightwork`.
- Photo is tied to `ConditionScore`, `ServiceVisit`, and `Aircraft`: Passed. The persisted condition-score photo includes `conditionScoreId`, `serviceVisitId`, and `aircraftId`; the upload API validates that the score matches the selected visit and aircraft.
- Photo appears with score in final PDF: Passed by code inspection. `lib/report-data.ts` loads client-visible score photos and `lib/report-pdf.tsx` renders up to four supporting photos per category. The final PDF route returns a valid PDF response.
- Photo appears with score in client portal: Passed by live client portal check for seeded score-specific completed-report photo captions.

Known limitation: The audit did not upload a fresh supporting photo through the browser. It verified the UI, API route, storage path helper, persisted demo data, and PDF/client portal rendering paths.

Files checked: `prisma/schema.prisma`, `components/ConditionScoreForm.tsx`, `components/PhotoUploadForm.tsx`, `app/api/photos/upload/route.ts`, `lib/photo-policy.ts`, `lib/report-data.ts`, `lib/report-pdf.tsx`, `app/(dashboard)/client-portal/page.tsx`.

### 7. General Service Photos - Pass

- General service visit photo upload still works: Passed by code inspection and persisted demo photo data with `conditionScoreId: null`.
- General photos can still be client-visible or internal: Passed. `PhotoUploadForm` exposes the client-visible checkbox only for general service photos.
- Internal general photos do not appear to client: Passed. Seeded internal general photo `photo-3` is `clientVisible: false`; live client portal HTML did not include its internal caption.

Files checked: `components/PhotoUploadForm.tsx`, `app/api/photos/upload/route.ts`, `lib/photo-policy.ts`, `lib/report-data.ts`, `app/(dashboard)/client-portal/page.tsx`, `lib/demo-prisma.ts`.

### 8. Upcoming Recommended Services - Pass

- Dashboard card links to `/recommendations?filter=upcoming`: Passed by live dashboard HTML check.
- Upcoming filter works: Passed by live route check and automated tests.
- Overdue filter works: Passed by live route check and automated tests.
- Due in 7 days filter works: Passed by live route check and automated tests.
- Due in 30 days filter works: Passed by live route check and automated tests.
- Propose Service Visit action works from upcoming list: Passed by route/link inspection. It links to `/service-visits/new?aircraftId={aircraftId}` and preserves the pending approval workflow.
- Client portal shows only assigned-client upcoming services: Passed by code inspection and client portal live check. Cross-client leakage is covered by automated tests because the demo data currently has only one client.

Files checked: `lib/upcoming-services.ts`, `app/(dashboard)/dashboard/page.tsx`, `app/(dashboard)/recommendations/page.tsx`, `app/(dashboard)/client-portal/page.tsx`, `tests/upcoming-services.test.ts`.

### 9. Cancel, Archive, Delete - Partial Pass

- Admin can cancel: Passed by code inspection and live Admin page showing `Service Visit Management`.
- Admin can archive: Passed by code inspection and live Admin page showing `Service Visit Management`.
- Admin can soft-delete with `DELETE` confirmation and reason: Passed by code inspection and automated tests. The current implementation uses soft delete fields.
- Technician cannot delete: Passed by automated access-control tests.
- Client Viewer sees none of these controls: Passed by access-control tests and client route behavior.
- Archived/deleted visits are hidden from normal lists: Passed by automated tests and list query inspection.

Known limitation: The audit did not actually cancel/archive/delete a live visit because those are destructive workflow mutations. Server actions and tests cover the required behavior.

Files checked: `app/(dashboard)/service-visits/[id]/page.tsx`, `app/(dashboard)/service-visits/page.tsx`, `app/(dashboard)/calendar/page.tsx`, `tests/access-control.test.ts`.

### 10. Reports and PDFs - Partial Pass

- Proposed Service Confirmation PDF works: Passed. Scheduled confirmation route returned `200 application/pdf`.
- Final Aircraft Condition Maintenance Report PDF works: Passed. Final report route returned `200 application/pdf`.
- PDF routes enforce client ownership: Passed for Admin, assigned Client Viewer, and Pending Approval live route checks. Other-client denial is covered by automated tests because the demo data currently has only one client.
- Pending users cannot access PDFs: Passed. Pending demo user was redirected to `/pending-approval` instead of receiving the PDF.

Known limitation: PDF binary responses were validated by HTTP status, content type, and `%PDF-` header. Full text extraction was not performed because `pdftotext` is not installed in this environment.

Files checked: `app/api/reports/[id]/pdf/route.ts`, `app/api/service-visits/[id]/scheduled-confirmation/pdf/route.ts`, `lib/report-data.ts`, `lib/report-pdf.tsx`, `lib/scheduled-service-pdf.tsx`, `tests/access-control.test.ts`.

### 11. Security and Access Control - Partial Pass

- Client Viewer cannot access staff routes: Passed. Client Viewer was redirected from `/dashboard` and `/recommendations?filter=upcoming` to `/client-portal`.
- Client Viewer cannot see other clients' aircraft, reports, photos, recommendations, upcoming services, or PDFs: Passed by code inspection and automated tests. Live cross-client verification was not possible because demo data has one client.
- Pending users cannot access app data: Passed by live redirects and code inspection.
- Supabase service role key is not exposed client-side: Passed by search. `SUPABASE_SERVICE_ROLE_KEY` appears only in server-side upload helpers/routes; client components use only `NEXT_PUBLIC_SUPABASE_*` values.

Files checked: `lib/access-control.ts`, `lib/auth.ts`, `app/api/photos/upload/route.ts`, `lib/aircraft-image.ts`, `tests/access-control.test.ts`.

### 12. Build and Test Results - Pass

- `npm run build`: Passed.
- `npm run typecheck`: Passed.
- `npm run test`: Passed. 4 test files passed, 25 tests passed.
- `npm run lint`: Passed. No ESLint warnings or errors. Note: `next lint` reports a deprecation notice for Next.js 16, but it completed cleanly.

### Field Test Recommendation

Ready for a controlled internal field test with one known JetGlow aircraft/service visit and internal users. Not ready for real client aircraft data until these production items are closed:

- Move service and aircraft photos from public/demo URLs to private Supabase buckets with signed URLs.
- Re-test Google OAuth with a real Supabase Google provider configuration.
- Re-test the approval workflow by creating a fresh proposed visit, approving it as a client, then starting it as staff.
- Decide whether the Admin `Start With Admin Override` path should remain enabled during client approval pilots.
- Add a second demo client for live cross-client access-control verification.

## Access Controls Enforced

- Unknown Google OAuth users are created as `PENDING_APPROVAL`.
- Pending users are redirected to `/pending-approval` and cannot access app data, PDFs, admin pages, or photo upload.
- Admin users can access all operational data and approve/suspend users at `/users`.
- Technicians can access operational pages and upload service photos, but cannot access `/users`.
- Client viewers can access `/client-portal` only.
- Client portal queries are scoped to the viewer's assigned `clientId`.
- Client portal data includes only completed/report-sent visits, all condition scores/scoring notes for assigned aircraft, client-visible photos, and client-visible open recommendations.
- PDF report downloads allow Admin/Technician access to all reports, and Client Viewer access only when the report belongs to their assigned client and the visit is completed/report-sent.
- Photo upload API is restricted to Admin and Technician roles.

## Actionable Dashboard

What works:

- `/dashboard` now acts as the Admin/Technician command center instead of a passive metrics page.
- Dashboard metric cards are clickable and include a visible `View` affordance.
- Quick Actions appear near the top for Add Aircraft, Add Client, Propose Service Visit, View Calendar, Upcoming Services, Open Recommendations, and Reports.
- Dashboard panels show Service Approvals Needed, Scheduled Visits, In Progress Visits, Upcoming Recommended Services, and high-priority Open Recommendations.
- Aircraft-specific dashboard rows use `AircraftTitleHeader` so aircraft thumbnails, tail numbers, make/model, client, status/program, and supporting text are consistent.
- Empty states are included for pending approvals, scheduled visits, in-progress visits, upcoming services, and high-priority recommendations.

Clickable metric routes:

- `Total aircraft` -> `/aircraft`
- `Active service visits` -> `/service-visits?filter=active`
- `Pending client approvals` -> `/service-visits?filter=pending-client-approval`
- `Change requested` -> `/service-visits?filter=change-requested`
- `Scheduled visits` -> `/service-visits?filter=scheduled`
- `In progress visits` -> `/service-visits?filter=in-progress`
- `Completed reports` -> `/reports`
- `Open recommendations` -> `/recommendations?filter=open`
- `Upcoming services` -> `/recommendations?filter=upcoming`
- `Overdue services` -> `/recommendations?filter=overdue`

Filter support:

- `/service-visits` supports `active`, `pending-client-approval`, `change-requested`, `scheduled`, `in-progress`, `completed`, `canceled`, `archived`, and Admin-only `deleted`.
- `/service-visits?filter=pending` remains accepted as a compatibility alias for `pending-client-approval`.
- `/recommendations` supports `open`, `upcoming`, `overdue`, `due-7`, `due-30`, and `completed`.
- `open`, `due-7`, and `due-30` normalize to the existing recommendation worklist filters.

Access control notes:

- Admin and Technician users can access `/dashboard`.
- Client Viewer users remain redirected to `/client-portal`.
- Pending Approval users remain redirected to `/pending-approval`.
- Admin-only user management is not exposed as a dashboard quick action.

Verification:

- Added automated tests for service visit filter normalization and where clauses.
- Extended upcoming services tests to cover recommendation filter aliases.
- Build, typecheck, test, and lint results should be re-run after this section whenever dashboard behavior changes.

## Aircraft Model Lookup Database

What works:

- Added `AircraftModel` mapped to the `aircraft_models` table with `id`, `manufacturer`, `model`, `aircraft_type`, `source_url`, `created_at`, and `updated_at`.
- Added optional `Aircraft.aircraftType` and `Aircraft.manufacturer` fields while preserving the existing required `Aircraft.make` field for compatibility with current UI, PDFs, reports, and service visit pages.
- Copied the Controller aircraft CSV into `prisma/data/controller_aircraft_clean_jetglow.csv`.
- `prisma/seed.ts` imports the CSV into `aircraft_models` and refreshes the table during seeding.
- Local demo mode loads the same CSV so dependent dropdowns work without a configured Postgres database.
- Aircraft create/edit forms now use dependent dropdowns: Aircraft Type -> Manufacturer -> Model.
- Manual override paths are available for `Manufacturer not listed` and `Model not listed`.
- Selected aircraft type, manufacturer, and model are saved as plain text on the aircraft record; the aircraft record does not depend on `aircraft_models` with a required foreign key.
- Added Admin-only `/aircraft-models` page for uploading a replacement CSV and refreshing the lookup table.

Access control notes:

- Admin users can open `/aircraft-models` and upload a replacement CSV.
- Technician users can use the aircraft create/edit dropdowns but cannot access the CSV replacement tool.
- Client Viewer and Pending Approval users cannot access aircraft management or the aircraft model import page.

Verification:

- Added automated CSV parser tests covering valid rows, duplicate skipping, unsupported type filtering, and required headers.
- Added `/aircraft-models` to access-control tests as an Admin-only route.
- Prisma Client was regenerated after adding `AircraftModel`, `Aircraft.aircraftType`, and `Aircraft.manufacturer`.

Known limitations:

- Existing aircraft without `aircraftType` are still valid. The form attempts to infer the type from the lookup table using the stored make/manufacturer and model.
- Demo-mode CSV replacement persists through the local demo persistence layer, but production should use Postgres migrations/seeding and an authenticated Admin upload.

## Active Non-Program Customer Workflow

What works:

- The app no longer relies on program enrollment to treat a customer/aircraft as recurring.
- Added `clientRelationshipType` on aircraft with `Active Non-Program` as the default for new aircraft.
- Added aircraft usage/rule fields: `usageProfile`, `hangarStatus`, `recommendedServiceIntervalDays`, `recommendedServiceType`, and `recommendationOverride`.
- Updated supported programs to `NONE`, `ORBIT`, `MAINTAIN`, `RESET`, `ARMOR`, and `CLARITY`.
- Added `serviceVisitType` and `serviceCategory` to service visits.
- New service visits default to `Individual Service` unless the selected aircraft is enrolled in a recurring program such as ORBIT, MAINTAIN, or ARMOR.
- Service visit completion now updates aircraft `lastServiceDate`, calculates/stores the Recommended Next Service interval/date/type, creates the final report record, and can create a follow-up recommendation from the same completion panel.
- Follow-up recommendation fields include recommended service type, follow-up date, priority, client-facing summary, internal notes, and client-visible toggle.
- Follow-up recommendations are client-visible by default.
- Existing Upcoming Recommended Services, recommendations, dashboard, and client portal flows continue to use `Aircraft.nextRecommendedServiceDate` and open recommendations.

Rule-based recommendations:

- Added `lib/recommendation-rules.ts` for Phase 1 defaults.
- Category follow-up suggestions include 45-day exterior/interior refresh, 120-day full detail/decontamination/gear well, 180-day paint correction/window restoration, 90-day ceramic/brightwork/de-ice, 30-day post-trip/airshow, and manual dates for custom/pre-sale.
- Non-program intervals are based on aircraft type, usage profile, and hangar status.
- Program intervals cover ORBIT, MAINTAIN, and ARMOR. RESET and CLARITY do not auto-schedule recurring work and fall back to category/staff recommendations.

Access and wording:

- Admin/Technician can override recommended interval, recommended date, and recommended service type on aircraft edit.
- Client-facing wording uses `Recommended Next Service`.
- The disallowed customer wording from the workflow brief is not used in the app.

Verification:

- Added automated tests for default visit type, category follow-up intervals, non-program recommendation intervals, and program recommendation intervals.

## Upcoming Recommended Services

What works:

- The dashboard `Upcoming services` metric links to `/recommendations?filter=upcoming`.
- The dashboard `Upcoming Recommended Services` panel links each aircraft row to its aircraft profile.
- Staff navigation includes `Upcoming Services`.
- `/recommendations` now supports Upcoming, Overdue, Due in 7 days, Due in 30 days, and All open recommendations filters.
- Upcoming includes aircraft `nextRecommendedServiceDate` and open recommendation due dates from today through the next 30 days.
- Each upcoming row uses `AircraftTitleHeader`, shows aircraft/client/program context, due date, recommended service type, priority/status, last service date, and summary text when available.
- Admin and Technician users can click `Propose Service Visit`, which opens `/service-visits/new?aircraftId={aircraftId}` and preserves the `PENDING_CLIENT_APPROVAL` workflow.
- Aircraft detail pages show an `Upcoming Recommended Service` card when the aircraft or an open recommendation is due in the next 30 days.
- Client portal shows assigned-client upcoming recommended services only, with read-only aircraft/recommendation/date/status details and a lightweight `Request Scheduling` mail link.

Access control notes:

- Admin and Technician users can view all upcoming service items.
- Client Viewer users only see upcoming services for their assigned client through `/client-portal`.
- Pending Approval users cannot access upcoming service data because operational routes and the client portal remain blocked.

Known limitations:

- Phase 1 links recommendation-backed upcoming rows to the aircraft profile because a dedicated recommendation detail route is not implemented yet.
- `Request Scheduling` in the client portal is a mail link, not a tracked scheduling request workflow.

## Upcoming Recommended Services Verification

Dashboard link status:

- Passed. The dashboard `Upcoming services` metric links to `/recommendations?filter=upcoming`.
- Passed. The dashboard `Upcoming Recommended Services` preview rows link to aircraft detail pages.
- Fixed during verification: the dashboard now loads all candidate aircraft before computing the upcoming count instead of counting only the first five rows.

Filters verified:

- Passed. Upcoming includes aircraft `nextRecommendedServiceDate` values and open recommendation due dates from today through the next 30 days.
- Passed. Overdue, Due in 7 days, Due in 30 days, and All open recommendations routes render their filter controls and expected demo items.
- Automated tests cover upcoming, overdue, 7-day, 30-day, and invalid filter normalization behavior.

Propose Service Visit status:

- Passed. Staff upcoming rows expose `Propose Service Visit` links to `/service-visits/new?aircraftId={aircraftId}`.
- Passed. Aircraft detail due-soon cards expose the same `Propose Service Visit` action.
- Passed. The service visit creation page preselects the aircraft, shows the aircraft context card, and keeps the visit status as `Pending Client Approval`.
- The server action creates proposed visits with `status: PENDING_CLIENT_APPROVAL`, creates a pending/tentative calendar event, and does not start service.

Client portal scoping status:

- Passed. Client Viewer users are redirected away from the staff `/recommendations?filter=upcoming` route and back to `/client-portal`.
- Passed. Client portal upcoming services are scoped through the assigned client query and show read-only due service/recommendation details.
- Passed. Client Viewer users do not see `Propose Service Visit`; they only see the lightweight `Request Scheduling` mail link.
- Passed. Pending Approval users are redirected to `/pending-approval` and cannot access staff upcoming routes or the client portal.

Known limitations:

- Recommendation-backed upcoming items link to aircraft detail because a dedicated recommendation detail route is not implemented in Phase 1.
- Client `Request Scheduling` is a mail link, not a tracked client scheduling-request workflow.
- Empty-state wording is generic across recommendation filters, with the required next-30-days message shown when no upcoming services are due.

## Aircraft Profile Images

What works:

- Each aircraft supports one primary representative image using `aircraftImageUrl`, `aircraftImagePath`, and `aircraftImageUploadedAt`.
- Admin and Technician users can upload or replace the image from aircraft create/edit pages.
- The aircraft form supports desktop file selection and mobile camera/photo-library upload, with an on-page preview before saving.
- In local demo mode without Supabase, uploaded aircraft images are written to `public/demo-uploads/aircraft-profile-images/{aircraftId}` and reloaded from that path after refresh/server restart.
- In Supabase mode, images are uploaded to `SUPABASE_AIRCRAFT_IMAGE_BUCKET` when set, otherwise `SUPABASE_STORAGE_BUCKET`, and the saved URL/path are written back to the Aircraft record.
- Missing images render a professional aircraft placeholder and do not break layouts.
- `AircraftTitleHeader` provides a reusable aircraft thumbnail/title pattern for aircraft-specific page headers, service visit cards, calendar rows, reports, recommendations, and client portal approval/report surfaces.

Where thumbnails appear:

- Aircraft list cards
- Aircraft detail hero image
- Aircraft detail and edit page title headers
- Service visit detail header
- Service visit creation context when an aircraft is prefilled
- Service visit list cards
- Dashboard aircraft/service visit rows
- Calendar event cards
- Report cards
- Recommendation cards
- Client detail assigned-aircraft and service-history cards
- Client portal aircraft cards
- Client portal service approval cards
- Scheduled-service and final condition report PDF headers when a usable aircraft image URL is available

Limitations:

- This is one primary image only, not a gallery.
- Demo mode can store temporary data URLs in memory.
- Seed data includes image paths for demo aircraft but intentionally leaves URLs empty so placeholder behavior is visible without external assets.
- PDF aircraft images depend on `@react-pdf/renderer` being able to load the stored image URL/data URL. If an image cannot be loaded by the PDF renderer, the report still falls back to the text aircraft identity.

Production storage/security warning:

- Phase 1 can use public Supabase Storage URLs for demos.
- Before real customer launch, store aircraft images in a private bucket and serve short-lived signed URLs scoped to the requesting user's role and assigned client.

Manual verification:

1. Login as Admin or Technician.
2. Open `/aircraft/[id]/edit`.
3. Upload an aircraft profile photo.
4. Save.
5. Refresh the edit page and confirm the image still appears.
6. Open `/aircraft` and confirm the thumbnail appears.
7. Open a service visit for that aircraft and confirm the header thumbnail appears.
8. Login as Client Viewer and confirm the assigned aircraft image appears in the client portal.

## Aircraft Thumbnail Persistence

Test result: Passed.

Storage bucket used:

- Local demo mode was verified using persisted files under `public/demo-uploads/aircraft-profile-images`.
- Supabase mode uses `SUPABASE_AIRCRAFT_IMAGE_BUCKET` when set, otherwise `SUPABASE_STORAGE_BUCKET`.

Aircraft fields used:

- `aircraftImageUrl`
- `aircraftImagePath`
- `aircraftImageUploadedAt`

Verified pages:

- `/aircraft`
- `/aircraft/demo-g500`
- `/aircraft/demo-g500/edit`
- `/service-visits/demo-completed-visit`
- `/client-portal` as the assigned Client Viewer

Manual verification performed:

1. Uploaded a test aircraft thumbnail through the same aircraft image helper used by the create/edit forms.
2. Confirmed the helper returned and saved `aircraftImageUrl`, `aircraftImagePath`, and `aircraftImageUploadedAt`.
3. Restarted the Next.js dev server and cleared the local `.next` cache.
4. Confirmed the persisted thumbnail URL rendered on the aircraft list, aircraft detail, aircraft edit, service visit header, and client portal.
5. Replaced the image with a second file, restarted the app again, and confirmed every verified page rendered the replacement URL instead of the previous one.
6. Confirmed the in-app browser showed `/aircraft` as Demo Admin with the persisted thumbnail path present in the page HTML and `N123JG` visible.

Create/edit flow notes:

- Aircraft edit/replacement uploads persist by uploading the file, saving the returned URL/path/uploaded-at fields to the Aircraft record, and rendering thumbnails from those saved fields.
- Aircraft create supports image upload by creating the Aircraft record first, uploading the image with the new aircraft ID, updating the Aircraft image fields, and redirecting back into the aircraft workflow.
- Upload failures redirect back to the aircraft edit screen with a user-facing image error instead of silently failing.

Known limitations:

- This remains a one-image thumbnail feature, not a gallery.
- Local demo mode persists uploaded files on disk, but other demo record edits are still in-memory unless backed by Postgres.
- Automated browser file-picker upload was not used in this verification because the in-app browser automation surface does not expose file selection; the shared server-side upload helper and rendered app pages were verified directly.

Production storage/security warning:

- Phase 1 may use public Supabase Storage URLs for demos and internal testing.
- Before real client launch, move aircraft thumbnails to a private bucket and hydrate them with short-lived signed URLs scoped to the requesting user's role and assigned client.

## AircraftTitleHeader Usage Verification

Test result: Passed.

Reusable component:

- `components/AircraftTitleHeader.tsx`
- Displays the aircraft thumbnail, tail number, make/model, optional client name, optional status badge, optional program badge, and compact/standard/large size variants.
- Handles missing images through `AircraftThumbnail`, which shows a professional `No Aircraft Image` placeholder instead of a broken image icon.
- Supports long tail numbers, long client names, and mobile/card layouts with wrapping text, fixed thumbnail sizing, object-cover image treatment, rounded corners, and consistent spacing.

Pages verified:

- `/aircraft`
- `/aircraft/[id]`
- `/aircraft/[id]/edit`
- `/service-visits`
- `/service-visits/[id]`
- `/service-visits/new` when `aircraftId` is prefilled
- `/calendar`
- `/reports`
- `/recommendations`
- `/clients/[id]` assigned-aircraft and service-history cards
- `/dashboard` upcoming aircraft and recent service visit rows
- `/client-portal` aircraft cards
- `/client-portal` service approval cards
- `/client-portal` scheduled service rows
- `/client-portal` completed report rows

Pages fixed during verification:

- Client portal scheduled service rows now use `AircraftTitleHeader`.
- Client portal completed report rows now use `AircraftTitleHeader`.
- `AircraftTitleHeader` was tightened for long text wrapping and compact card layouts.

Known limitations:

- Aircraft selection dropdowns still use plain text labels because they are form controls, not aircraft-title/card surfaces.
- Calendar descriptions and email/PDF subjects still include plain text aircraft identity for readability and are not visual title components.
- This remains a single primary aircraft image, not a gallery.

PDF header status:

- Scheduled-service confirmation PDFs include the aircraft profile image in the header when `aircraftImageUrl` is available and loadable by `@react-pdf/renderer`.
- Final condition report PDFs include the aircraft profile image in the header when `aircraftImageUrl` is available and loadable by `@react-pdf/renderer`.
- If the PDF renderer cannot load the image URL/data URL, the PDF still includes the aircraft tail number and make/model as text.

## Aircraft To Service Visit Workflow

What works:

- Admin and Technician users can open an aircraft profile and use the prominent `Propose Service Visit` button near the top of the page.
- The button routes to `/service-visits/new?aircraftId={aircraftId}` with the aircraft already selected.
- New visits default to `PENDING_CLIENT_APPROVAL`, not `SCHEDULED` or `IN_PROGRESS`.
- The new service visit page shows an aircraft context card with thumbnail, tail number, make/model, client, program type, last service date, and next recommended service date.
- Proposed service creation creates a tentative internal `CalendarEvent`, prepares a proposed-service confirmation PDF, and optionally sends an approval alert if email delivery is configured.
- Client Viewers see a `Service Approvals` section in `/client-portal` where they can approve their assigned client's proposed visits or request a change with a message.
- Client approval records the approving user/timestamp, moves the visit to `SCHEDULED`, and confirms the calendar event.
- Client change requests record the requester/timestamp/message and move the visit to `CHANGE_REQUESTED`.
- After creation, the app redirects directly to `/service-visits/[newVisitId]`, where proposed visits show read-only planning information, proposed PDF download, email status, and approval/change status.
- Condition scoring, photo uploads, recommendations, completion, and final condition report generation stay locked until client approval moves the visit to `SCHEDULED` and JetGlow clicks `Start Service`.
- Aircraft profiles now show active visits, scheduled/draft visits, and recent completed visits with links back to each technician workspace.

Access control:

- Visit creation remains restricted to Admin and Technician users.
- Client Viewer and Pending Approval users cannot access `/service-visits/new`.
- Client Viewer users can see their assigned client's proposed/scheduled visits, approval actions, confirmation PDFs, and completed/report-sent condition reports through the scoped client portal.
- Pending users cannot access scheduled PDFs or service visit data.

Field test flow:

1. Open `/aircraft`.
2. Select an aircraft profile.
3. Click `Propose Service Visit`.
4. Confirm the aircraft/client context is pre-filled.
5. Choose service type, location, technician, notes, and next recommended service date.
6. Create the proposed visit and confirm the tentative calendar event/PDF information appears.
7. Login as Client Viewer and approve the proposed service or request a change.
8. Confirm approved visits move to `SCHEDULED`.
9. Click `Start Service` only when the technician is ready to begin field work.
10. Continue condition documentation on the unlocked service visit workspace.

## Service Approval Workflow

Test result: Passed after fixes.

What passed:

- Admin can open an aircraft profile, click `Propose Service Visit`, create a proposed visit with date, time window, location, planned services, client-facing notes, internal notes, and client email.
- Proposed visits are saved as `PENDING_CLIENT_APPROVAL`, redirect to the service visit detail page, create a tentative internal calendar event, and prepare a proposed-service confirmation PDF.
- Email delivery remains optional in Phase 1. When email is not configured, the UI records and displays the approval alert as `Not Sent` instead of failing the workflow.
- Pending approval and change-requested visits lock condition scores, photo uploads, recommendations, completion, final condition report generation, and service start.
- Client Viewer users see only their assigned client's approval requests in `/client-portal`, can review proposed date/time/location/services/client-facing notes, and cannot see internal notes.
- Client approval records `approvedByUserId` and `approvedAt`, moves the visit to `SCHEDULED`, and updates the related calendar event to confirmed/approved.
- Client change requests require a message, record requester/timestamp/message, move the visit to `CHANGE_REQUESTED`, and show the request clearly on the admin/technician service visit page.
- Admin/Technician users can revise and resubmit a change-requested visit for approval.
- Approved scheduled visits remain locked for field documentation until JetGlow clicks `Start Service`.
- Starting service records `actualStartedAt`, moves the visit to `IN_PROGRESS`, and unlocks condition scores, photos, recommendations, technician notes, completion, and final report workflow.
- `/calendar` shows pending approval, scheduled/confirmed, change-requested, in-progress, and completed visits with plain-English labels.
- Client Viewer users cannot start service, edit proposed visits, upload photos, add scores, or access operational pages.
- Pending Approval users are redirected to `/pending-approval` and cannot access approvals, PDFs, calendar events, uploads, or service visit data.

What failed and was fixed:

- Scheduled visits briefly unlocked documentation before `Start Service`; fixed by treating `SCHEDULED` as a planning-locked state until service is explicitly started.
- Some UI surfaces displayed raw enum-style statuses; fixed with a shared `formatStatus` helper and applied across service visits, calendar, reports, dashboard, PDFs, client portal, and the proposal form.
- The dashboard completed report count included proposed-service confirmation records; fixed to count completed/report-sent service visits instead.
- Demo Pending Approval login redirected toward the dashboard before role guards caught it; fixed to route directly to `/pending-approval`.
- Scheduled confirmation PDF access was too narrow after an approved visit moved to `IN_PROGRESS`; fixed so the assigned Client Viewer can still download their own proposed/scheduled confirmation while ownership checks remain enforced.

Known limitations:

- Phase 1 does not send approval emails unless SMTP/email environment variables are configured.
- Calendar events are internal database records only; there is no external Google/Outlook calendar sync yet.
- Admin override start stores reason and timestamp, but full audit logging is reserved for a later phase.
- Resubmitting a change-requested visit updates the proposed visit and calendar state, but automated resend behavior depends on the same optional email configuration.

PDF status:

- Proposed and scheduled confirmation PDFs are available from the service visit and client portal for authorized users.
- The confirmation PDF language changes from proposed/pending to scheduled/approved after client approval.
- Final Aircraft Condition Maintenance Reports remain separate and are available to Client Viewer users only for their assigned client's completed/report-sent visits.

Calendar status:

- Proposed visits create tentative/pending calendar events.
- Client approval confirms the calendar event.
- Client change requests mark the calendar event as change requested.
- Starting service moves the visit into the in-progress operational workflow.

Access control notes:

- Admin and Technician users can create, revise, resubmit, start, complete, and report on service visits.
- Client Viewer users are scoped to their assigned `clientId` and cannot access other clients' proposed visits, PDFs, reports, aircraft, photos, or recommendations.
- Pending Approval users cannot access workflow data routes or PDFs.

## Condition Scoring Visibility

What works:

- Condition scoring categories no longer expose `Client-visible`, `Internal-only`, or visibility selector controls.
- Each condition score includes only score, technician notes, and recommended action.
- Saved condition scores are forced to `clientVisible: true` for Phase 1 database compatibility.
- Final Aircraft Condition Maintenance Reports include all condition scores and all scoring notes/recommended actions.
- Client portal completed/report-sent visit data loads all condition scores for the assigned client's aircraft.
- Existing internal-only controls remain available for service photos, recommendations, service visit internal notes, and planning notes.

Implementation note:

- The `ConditionScore.clientVisible` field remains in the Prisma schema to avoid migration churn in the MVP, but UI and save logic no longer allow internal-only scoring.
- Seed/demo score language no longer depends on hidden condition score visibility.

## Condition Score Supporting Photos

What works:

- `Photo.conditionScoreId` optionally links a photo to a specific condition score while keeping the photo tied to the same `ServiceVisit` and `Aircraft`.
- Admin and Technician users can upload supporting photos directly inside each condition scoring category once the visit documentation workspace is unlocked.
- Score-specific photo uploads default the category to the scoring category, support Before/During/After/Concern stage selection, caption entry, and force `clientVisible: true`.
- The existing general service visit photo upload area remains available for aircraft overviews, work-in-progress photos, damage concerns, marketing documentation, and internal documentation.
- General photos can still be marked client-visible or internal; score-specific photos do not expose an internal-only toggle.
- Service visit detail pages show supporting photos under the associated scoring category.
- Client portal completed report sections show condition scores with supporting photo thumbnails for the assigned client's aircraft.
- Final Aircraft Condition Maintenance Report PDFs group condition findings by category and include up to four supporting photos per category.
- Existing service visit photos without `conditionScoreId` continue to work as general service visit photos.

What was fixed and verified:

- Local demo photo records are now included in the demo persistence layer, so uploaded score-specific and general service photos survive refresh/navigation and local server restarts.
- A real Admin upload to `/api/photos/upload` for `demo-in-progress-visit` saved `conditionScoreId`, `serviceVisitId`, `aircraftId`, `clientVisible: true`, and the score-specific storage path.
- A real Admin upload without `conditionScoreId` confirmed the existing general service visit photo workflow still works independently.
- The service visit workspace was verified to show 11 condition-photo upload areas, no condition-score internal-only toggle, and the persisted supporting photo caption after restart.
- Client portal completed report content was verified as Client Viewer with condition scores, scoring notes, recommended actions, and score-specific photo captions for the assigned client's aircraft.
- The final report PDF route was verified with the service visit id route parameter and returned a valid PDF response.

Pages verified:

- `/service-visits/demo-in-progress-visit`
- `/client-portal`
- `/api/photos/upload`
- `/api/reports/demo-completed-visit/pdf`

PDF behavior:

- The final Aircraft Condition Maintenance Report includes all condition scores and client-facing score-specific supporting photos.
- PDF output limits supporting photos to four per condition category; the full photo history remains in the app.

Client portal behavior:

- Client Viewer users see condition scores and score-specific supporting photos only for their assigned client's completed/report-sent aircraft history.
- Client Viewer users cannot upload score photos or access the technician workspace.

Storage/path behavior:

- Supabase and local demo uploads share the same upload endpoint.
- Score-specific photo paths use `service-visits/{serviceVisitId}/condition-scores/{conditionScoreId}/{timestamp}-{filename}`.
- General service visit photos keep the existing service-visit photo behavior.
- Local demo uploads are stored as data URLs in `public/demo-uploads/demo-data/photo.json` for Phase 1 field testing.

Production storage/security warning:

- Phase 1 may still use public Supabase Storage URLs for demos.
- Before real client launch, score-specific condition photos should be covered by the same private bucket and signed URL plan as other service photos.

Known limitations:

- Phase 1 does not include photo deletion/reordering controls inside each condition category.
- Local demo persistence is intended for MVP testing only; production storage should rely on Supabase Storage and PostgreSQL records.

## Service Visit Cancel, Archive, And Delete

What works:

- Admin users see a clearly separated `Service Visit Management` area at the bottom of `/service-visits/[id]`.
- Technician users can cancel and archive visits, but cannot soft-delete them.
- Client Viewer and Pending Approval users never see service visit management controls.
- Canceling a visit requires a cancellation reason, changes status to `CANCELED`, records `canceledAt` and `canceledByUserId`, preserves photos/reports/recommendations/scores, and updates the related calendar event to canceled.
- Archiving records `archivedAt` and `archivedByUserId`, preserves all related records, and hides the visit from default operational lists.
- Deleting is Admin-only, requires typing `DELETE`, requires a deletion reason, records `deletedAt`, `deletedByUserId`, and `deletionReason`, and preserves related records as a soft delete.
- Canceled, archived, and deleted visits lock field-work editing so stale forms cannot continue adding scores, photos, recommendations, notes, completion, or final reports.
- `/service-visits` and `/calendar` hide archived/deleted visits by default and include filters for Active, Scheduled, Pending Approval, Change Requested, Canceled, Archived, and Admin-only Deleted views.
- Dashboard, reports, aircraft detail history, photo uploads, and client portal views exclude archived and soft-deleted visits from default workflows.
- Client portal can show active canceled visits clearly labeled as canceled, but does not show archived or deleted visits.

Known limitations:

- Phase 1 uses soft delete only; a future operational policy can decide whether hard deletion should ever be allowed for clean test records.
- Full audit-log tables are not implemented yet; lifecycle audit fields live directly on `ServiceVisit`.
- Archived completed reports are hidden from the client portal by default. A future admin-controlled client-visible archive policy can be added if JetGlow wants historical archived reports exposed.

## Active Non-Program And Recommended Next Service Verification

Verification date: 2026-06-30.

Status: Passed with one fix applied.

What was verified:

- `Aircraft` includes `clientRelationshipType`, `programType`, `usageProfile`, `hangarStatus`, `recommendedServiceIntervalDays`, `recommendedServiceType`, `nextRecommendedServiceDate`, and `lastServiceDate`.
- `ServiceVisit` includes `serviceVisitType` and `serviceCategory`.
- New aircraft default to `ACTIVE_NON_PROGRAM`; if staff select a true recurring program such as ORBIT, MAINTAIN, or ARMOR while leaving the relationship at the default, the save action now treats the aircraft as `PROGRAM_ENROLLED`.
- New proposed service visits default to `INDIVIDUAL_SERVICE` unless the aircraft is actually `PROGRAM_ENROLLED` in ORBIT, MAINTAIN, or ARMOR.
- Completing a service visit updates aircraft `lastServiceDate`, calculates/stores the Recommended Next Service date/type/interval, creates the final condition report record, and lets Admin/Technician create a client-visible follow-up recommendation with optional internal notes.
- Dashboard upcoming-service logic uses `Aircraft.nextRecommendedServiceDate`, aircraft `recommendedServiceType`, and open recommendation due dates.
- Client portal wording uses `Recommended Next Service`.
- Code search found no use of `one-off customer`, `one-off`, `one off`, or `oneoff`.
- Admin/Technician completion controls allow overriding follow-up date, type, interval, and priority before saving.

Fix applied:

- Program defaults previously depended only on `programType`. The rule now requires `clientRelationshipType === PROGRAM_ENROLLED` for program visit defaults and program-specific interval/type behavior.

Command results:

- `npm run typecheck`: Passed.
- `npm run build`: Passed.
- `npm run test`: Passed, 35 tests across 7 files.
- `npm run db:push`: Not run to completion because `DIRECT_URL` is not set in the local shell.
- `npm run db:seed`: Not run to completion because `DATABASE_URL` is not set in the local shell. The command was retried outside the sandbox after the local `tsx` IPC restriction and then failed at Prisma initialization due to the missing environment variable.

## Known Security Limitations

- Phase 1 can store public Supabase Storage URLs for demo convenience.
- Aircraft profile thumbnails also use Phase 1 public URLs or local demo data URLs.
- Before real client launch, the service photo bucket should be private and all client/report photo access should use short-lived signed URLs.
- Database row-level security policies should be added in Supabase before exposing direct client-side database access.
- Admin user approval currently supports role assignment and suspension back to `PENDING_APPROVAL`; full audit logs are not implemented in Phase 1.

## Production Requirements

- Configure Supabase Google OAuth redirect URLs for production.
- Run a real Prisma migration for the `PENDING_APPROVAL` role before deploying against production Postgres.
- Enable private Supabase Storage with signed URL hydration.
- Include aircraft profile image thumbnails in the private-storage signed URL plan.
- Confirm every Client Viewer has a valid `clientId`.
- Add operational audit logging for user approvals, report downloads, and photo visibility changes.
