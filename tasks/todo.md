# Baptism Capacity and Mass Intention Slot Tasks

## Task 1: Add shared business rules

**Description:** Define reusable rules for Baptism type capacity and the two
allowed Mass Intention slots. Add focused tests for Private, Common, mode
exclusivity, three-slot Common capacity, and invalid Mass Intention times.

**Acceptance criteria:**
- [x] A Private booking is allowed only when no booking exists at that
  date/time.
- [x] A Common booking is allowed only when the existing mode is Common and
  fewer than three Common bookings exist.
- [x] Private/Common mixing at the same date/time is rejected.
- [x] Only `09:00` and `10:00` are accepted as Mass Intention slots.

**Verification:**
- [x] `npm test -- --run src/server-rules.booking.test.ts`

**Dependencies:** None

**Files likely touched:**
- `parishweb/server-rules.js`
- `parishweb/server-rules.d.ts`
- `parishweb/src/server-rules.booking.test.ts`

**Estimated scope:** Small (1-3 files)

## Task 2: Add the Baptism type field contract

**Description:** Add a required Baptism type select field with `Private` and
`Common` options to Supabase, and update the seed script so fresh environments
receive the same field.

**Acceptance criteria:**
- [x] `baptismType` is present for the Baptism service.
- [x] Label is `Baptism type`, field type is `select`, and it is required.
- [x] Options are exactly `Private` and `Common`.
- [x] Existing service fields are not duplicated by the migration or seed.

**Verification:**
- [x] Review the migration/seed SQL and run the focused service-catalog tests.

**Dependencies:** None

**Files likely touched:**
- `parishweb/supabase/migrations/<timestamp>_baptism_type.sql`
- `parishweb/supabase/seed-service-catalog.sql`

**Estimated scope:** Small (2 files)

## Checkpoint: After Tasks 1-2

- [ ] Shared rules tests pass.
- [ ] Supabase field contract is complete and idempotent.

## Task 3: Enforce Baptism capacity in Postgres

**Description:** Extend the Postgres availability query and booking transaction
to read `baptismType`, calculate mode-exclusive capacity, and reject
over-capacity or mixed-mode requests before insertion.

**Acceptance criteria:**
- [x] Availability accepts a requested Baptism type and marks a date/time
  unavailable when its mode/capacity rule is exceeded.
- [x] Existing records without `baptismType` are treated as Private.
- [x] Common allows at most three bookings per date/time.
- [x] Private allows at most one booking per date/time.
- [x] Private/Common mixing at the same date/time is rejected.
- [x] Concurrent requests cannot exceed the limit because the check and insert
  run under the same transaction-scoped lock.
- [x] The Baptism type is saved in the same transaction as the booking request.

**Verification:**
- [x] `npm test -- --run src/services/postgres-service-availability.test.ts src/services/postgres-service-booking.test.ts`

**Dependencies:** Tasks 1-2

**Files likely touched:**
- `parishweb/server.js`
- `parishweb/src/services/postgres-service-availability.js`
- `parishweb/src/services/postgres-service-booking.js`
- focused repository tests

**Estimated scope:** Medium (4-6 files)

## Task 4: Validate Mass Intention slots in the API

**Description:** Update the Mass Intention create route to accept only the two
shared slots while keeping the existing date/time duplicate conflict check.

**Acceptance criteria:**
- [x] `09:00` and `10:00` are accepted.
- [x] Other time values return a `400` validation response.
- [x] Existing duplicate date/time requests still return `409`.

**Verification:**
- [x] Run focused server route/repository tests after adding route coverage.

**Dependencies:** Task 1

**Files likely touched:**
- `parishweb/server.js`
- focused server route tests

**Estimated scope:** Small (1-2 files)

## Checkpoint: After Tasks 3-4

- [ ] Server-side Baptism capacity behavior is verified.
- [ ] Mass Intention API validation and conflict behavior is verified.

## Task 5: Update the public Baptism booking UI

**Description:** Add a dedicated Baptism type control before date/time
selection, reload availability after a type change, and submit the selected
type with the booking details.

**Acceptance criteria:**
- [x] Baptism shows a required `Baptism type` control with `Private` and
  `Common`.
- [x] Changing the type clears the selected date/time and reloads availability.
- [x] The selected type is included in the booking details payload.
- [x] Non-Baptism services do not show the Baptism type control.
- [x] Existing booking validation and submission behavior remain intact.

**Verification:**
- [x] `npm test -- --run src/pages/ServicePage.test.tsx`

**Dependencies:** Tasks 2-3

**Files likely touched:**
- `parishweb/src/pages/ServicePage.tsx`
- `parishweb/src/pages/ServicePage.test.tsx`

**Estimated scope:** Small (2 files)

## Task 6: Update the Mass Intention UI

**Description:** Replace the free-form time input with a select containing
`9:00 AM` and `10:00 AM`, and submit the API-compatible `09:00`/`10:00`
values.

**Acceptance criteria:**
- [x] The control is required and has only the two requested slots.
- [x] The selected slot is included in the Mass Intention POST payload.
- [x] Existing offering, requester, and intention fields remain unchanged.

**Verification:**
- [x] `npm test -- --run src/pages/AdminOperationsPage.test.tsx`

**Dependencies:** Task 4

**Files likely touched:**
- `parishweb/src/pages/AdminOperationsPage.tsx`
- `parishweb/src/pages/AdminOperationsPage.test.tsx`

**Estimated scope:** Small (2 files)

## Task 7: Final verification

**Description:** Run all focused tests plus repository lint and production
build, then inspect the final diff for unintended changes.

**Acceptance criteria:**
- [x] Focused Baptism, Mass Intention, repository, UI, and server-rule tests
  pass.
- [x] Changed source files pass ESLint.
- [ ] Full repository lint passes. It remains blocked by an unrelated
  pre-existing unused `_args` in
  `parishweb/src/auth/postgres-admin-bootstrap.test.ts`.
- [x] TypeScript and Vite production build pass.
- [x] No unrelated files or deployment configuration are changed.

**Verification:**
- [x] `npm run test:run -- --pool=threads --maxWorkers=1`
- [ ] `npm run lint` — pre-existing `_args` failure
- [x] `npm run build` with a validation HTTPS API URL

**Dependencies:** Tasks 3-6

**Files likely touched:**
- No implementation files expected; only fixes discovered during verification.

**Estimated scope:** Small

## Checkpoint: Complete

- [x] All feature acceptance criteria are met.
- [x] Public flow and admin flow are manually verified with the two requested
  behaviors.
- [x] Plan and task list are updated to completed status.
- [ ] Full repository lint is not green because of the unrelated pre-existing
  `_args` warning.
