# JetGlow Orbit Field Test Checklist

Use this checklist during one real or simulated aircraft service visit.

## Technician Workflow

1. Login as Admin.
2. Confirm demo client exists: `JetGlow Demo Flight Department`.
3. Confirm demo aircraft exist:
   - `N123JG`, Gulfstream G500
   - `N456JG`, Embraer Phenom 300
4. Create a new service visit from `/service-visits/new`.
5. Open the service visit on a mobile-size screen.
6. Confirm the top workspace shows:
   - Tail number
   - Aircraft make/model
   - Client name
   - Service status
   - Service location
   - Service date
   - Next recommended service date
7. Add condition scores for all categories.
8. Add technician notes.
9. Add a client-facing summary.
10. Upload at least one before photo.
11. Upload at least one after photo.
12. Confirm uploaded photo thumbnails appear on the visit.
13. Add at least one client-visible recommendation.
14. Add at least one internal-only recommendation by leaving `Client-visible` unchecked.
15. Review the report readiness indicator.
16. Complete the visit.
17. Generate the PDF report.

## Client Viewer Check

1. Logout.
2. Login as Client Viewer.
3. Confirm the client can only access `/client-portal`.
4. Confirm the client only sees aircraft assigned to their client.
5. Confirm the client only sees completed reports.
6. Confirm the client only sees client-visible condition score notes.
7. Confirm the client only sees client-visible photos.
8. Confirm the client only sees client-visible recommendations.
9. Confirm internal-only recommendations are hidden.
10. Confirm the client cannot edit aircraft, visits, scores, photos, recommendations, reports, or users.

## Field Notes

- Use a phone camera for before/after/concern photos.
- Keep the client-facing summary concise and professional.
- Use internal-only notes for findings JetGlow should track but not include in the client report.
- Phase 1 public photo URLs are for MVP testing only. Production client launch requires private Supabase Storage and signed URLs.
