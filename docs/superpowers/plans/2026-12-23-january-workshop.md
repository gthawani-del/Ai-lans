# January workshop Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement task-by-task.

**Goal:** Confirm dates and venue on the existing homepage and allow editing in Homepage Studio.
**Architecture:** One event object in homepage JSON, normalized legacy documents, derived display and map URLs. Read published CMS content in both public pages.
**Tech Stack:** Next.js, React, native CSS, existing Supabase RPCs, Node tests and Playwright.
**Spec:** docs/superpowers/specs/2026-12-23-january-workshop-design.md

## Global Constraints
- Existing /register link unchanged; no down arrow on primary CTA.
- Existing #early anchor; responsive location map. No paid map APIs.
- No submission, permissions, validation, cohort or design redesign.

## Tasks
- [x] Red/green unit tests for workshop date formatting, legacy documents, CMS validation, derived labels, URLs and event JSON-LD. Implement lib/workshop-event.mjs and defaults.
- [x] Browser assertions for date, button, venue, directions and form route. Update HomePage.js, homepage.css, Homepage Studio fields and public site metadata. Keep existing CMS RPC/publish revision flow.
- [x] Sync registration display copy to public event via page server helper; no form logic changes.
- [x] Run full Node suite, production build and Chromium responsive checks. Review diffs.
- [ ] Publish feature branch/PR for review, not main.

- [x] Review corrections: stable generated-row markers, two consecutive dates, CMS mobile venue layout and local SQL persistence test.

**Deployment order:** Apply migration `20261223071551_homepage_workshop_event_validation.sql` to production only after approval; then merge feature branch, verify Vercel deployment and CMS preview. Existing legacy revisions are accepted. Do not publish an existing draft without checking its unrelated changes.

## Review focus
Legacy missing or invalid dates; cross-month and cross-year date formatting; arbitrary CMS map strings; preserving custom unrelated text; no overflow on narrow mobile or broken form navigation; CMS can edit dates without overriding unrelated media/SEO settings.

## QA evidence
- 36 Node tests passed.
- Production build passed; final browser checks passed at 320/390/768/1440 px, including original application navigation, anchor, card padding/layout, map iframe sizing/toggle and display copy (map iframe mocked for deterministic QA).
- Local component fixture: CMS legacy defaults, invalid-date rejection, responsive preview, derived copy, draft save/publish sequence, custom hero copy preserved. No live CMS writes.
- PGlite: migration rejects 8 bad event documents; valid, legacy and non-homepage revisions accepted. Google Maps embed HTTP 200, real tile/pin visual review pending.
- Current production CMS has a legacy draft (revision 2), no published revision. Do not publish the draft blindly; the app will use new defaults on deployment.
