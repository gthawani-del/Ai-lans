# weareailabs security hardening — first release

Intent: protect attendee records and payment state without changing the live homepage, registration design, or new application inputs. Audit source, deployed Edge Function source, live metadata and headers. Do not inspect applicant rows or execute exploit attempts against production.

## Approved approach

- Public registration is insert-only, including duplicate emails (case-insensitive exact equality). A valid submission returns a neutral, opaque receipt, not existing IDs or payment data; existing records and preferences cannot change. Maintain a private mapping of receipts to the existing or new registration for support. An atomic service-only RPC performs attendee/preference/receipt writes. Public form versions cannot assign payment or review states.
- Retire unused demo payment Edge endpoints with HTTP 410. Keep historical records unchanged. A future actual payment integration needs independent verified processing.
- Remove the backoffice PII cache from browser persistence; retain ordinary navigation preferences. Purge legacy cache on auth logout and app initialization. Add no-store on the admin response.
- Add safe browser security headers (frame restrictions, nosniff, explicit referrer policy) without interrupting map/YouTube/forms. Patch root Next.js in its existing maintenance line. CSP enforcement, role scoping, media lifecycle, upload privilege migration, server session limits and verified email ownership are follow-up tasks, because they require broader integration testing or business decisions.

Alternatives: requiring verified email for every duplicate edit adds auth/OTP infrastructure and an extra user step; chosen approach keeps unchanged normal submission. An opaque receipt mapped to the registration avoids inventing a reference or exposing an existing record. Disabling demo endpoints rather than editing payment state preserves existing records and removes the public capability. Patch-level upgrade is preferred over a major dependency migration.

No design, CTA, venue, fee, validation fields or selection/payment workflow changes for new submissions. No paid tooling. Production deployment needs verified code and database migration, followed by nonmutating checks.

## Support and follow-up
A receipt is a correlation reference, not proof of identity. Staff should verify ownership of the application through the existing privacy/support process before disclosing or changing details. An authorized database operator can map the provided receipt to the internal registration ID using `attendee_submission_receipts`; this lookup is not exposed publicly. Receipt rows cascade on applicant deletion. No legacy applicant records are changed by the migration.

The detailed diagnostic endpoints require a verified active staff bearer token before probes. PostCSS is pinned to a patched 8.5.23 version. Zod's major-version advisory still requires a compatibility upgrade; the public attendee handler now enforces body and collection bounds before Zod validation.
