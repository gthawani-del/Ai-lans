# weareailabs Security Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Block confirmed public registration/payment authorization issues and add safe browser security controls.

**Architecture:** Keep the existing frontend and form schema. Atomic service-only database function with opaque receipt mapping. Edge handler uses only this function; two demo endpoints return 410. Remove sensitive browser caching; add safe security headers and update the root framework.

**Tech Stack:** Next.js 15, Supabase Postgres and Edge/Deno, Node tests, PGlite.

**Spec:** `docs/superpowers/specs/2026-12-23-security-hardening-design.md`

## Global Constraints
- Existing applicant and payment records immutable from public requests.
- Normal new form stays available; preserve data fields, cohort and fee. No paid tooling, changes to page layout or privacy disclosures.
- No production exploit requests or PII reads. Regression tests use synthetic rows.
- Preserve draft/version history and other admin workflows. Stage before deploying.

## Review Focus
- Duplicate, paid, mixed-case and wildcard-containing email: response has no existing ID or payment data and DB rows/prefs unchanged.
- Race and partial failure: uniqueness + one transaction; no orphan committed applicant if options are invalid.
- Untrusted form version cannot assign payment state or bypass current schema.
- Public demo endpoints cannot mutate records even with valid-looking requests.
- Cache removal and headers must not block forms, map, or admin navigation.

### Task 1: Public registration and demo payment retirement
**Files:** `supabase/migrations/*_secure_attendee_submission.sql`, `supabase/functions/submit-attendee-registration/index.ts`, shared handler module, `supabase/functions/create-demo-stripe-session/index.ts`, `supabase/functions/complete-demo-stripe-payment/index.ts`, `tests/attendee-security.test.mjs`, SQL integration test, `app/register/RegistrationCheckoutV3.js` only receipt wording if necessary.
- [ ] Write failing tests for transaction, duplicate invariance and safe response; run to observe RED.
- [ ] Add private receipt table and service-only atomic RPC; keep database defaults and exact workshop/email unique index, write preferences only after successful new insert. Edge limits body, validates existing schema/current form version and invokes RPC; no sensitive existing record fetch. Return same schema for all valid requests.
- [ ] Make demo endpoints return 410 without DB or payment effects. Test.
- [ ] Run local SQL integration tests, Node suite, build; commit.

### Task 2: Safe web protections
**Files:** `lib/backoffice-session.js`, `app/backoffice/BackofficeSection.js`, `app/backoffice/AdminSessionContext.js`, `supabase/functions/backoffice-section-data/index.ts`, `next.config.mjs`, package manifests/lock, tests.
- [ ] Write failing cache-purge and security header tests and observe RED.
- [ ] Stop writing/reading private records in sessionStorage, clear old cache on auth lifecycle, no-store admin response. Add header config without restrictive CSP until compatibility review. Upgrade Next.js to patched 15.5.31 if registry supports it.
- [ ] Run entire test suite and build; review diff and commit.

## Final checks
- Fresh review of branch; no unaddressed critical/important findings within scope.
- Production migration registration must match actual version; deploy only reviewed Edge files; verify metadata/response headers and representative public page navigation without submitting production records.
- Report deferred audit findings and remaining live checks separately.

## Review addendum
- Diagnostic routes fail closed before upstream calls; send the existing back-office bearer for authorized health checks.
- Pin PostCSS to 8.5.23 and reject oversized collections before attendee Zod validation. Keep Zod migration separate to avoid disrupting form validation.
- Preserve optional null semantics in database ingestion and make security regression tests part of `npm test`.
