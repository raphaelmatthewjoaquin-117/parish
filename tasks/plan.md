# Implementation Plan: Baptism Capacity and Mass Intention Slots

## Overview

Add a required Baptism type choice (`Private` or `Common`) to the public
booking flow. Private Baptism allows one booking per date/time. Common Baptism
allows three bookings per date/time. Private and Common are mutually exclusive
at the same date/time. Add a constrained Mass Intention time-slot chooser with
`9:00 AM` and `10:00 AM` options, and validate those slots on the API.

## Architecture Decisions

- Use Postgres/Supabase as the production source of truth. Keep the existing
  SQL Server fallback unchanged unless a focused compatibility issue appears.
- Store the Baptism type in the existing `BaptismRequestDetail.ExtraFieldsJson`
  as `baptismType`. Do not add a new database column.
- Add `baptismType` as a required `select` service-field definition with
  `Private` and `Common` options. Keep the field definition editable through
  the existing service-field mechanism.
- Treat Baptism modes as mutually exclusive at one date/time:
  - A Private booking occupies the only slot at that date/time.
  - A Common booking may occupy up to three slots at that date/time.
  - Once a mode is present, the other mode is unavailable for that date/time.
- Enforce capacity inside the Postgres booking transaction so concurrent
  requests cannot exceed three Common bookings or create a mixed-mode time.
  Use a transaction-scoped Postgres lock keyed by service/date/time.
- Keep existing bookings without `baptismType` compatible by treating them as
  `Private` for capacity calculations.
- Define the two Mass Intention slots in shared server rules so the frontend
  and API use the same values: `09:00` and `10:00`.

## Task List

### Phase 1: Rules and data contract

- [x] Task 1: Add shared business rules and focused tests for Baptism capacity
  and Mass Intention slot validation.
- [x] Task 2: Add the Baptism type field to the Supabase migration/seed
  contract, with required `Private`/`Common` options.

### Checkpoint: Contract ready

- [x] Rule tests pass for Private, Common, mode exclusivity, and invalid slots.
- [x] Fresh and existing Supabase setups can resolve `baptismType`.

### Phase 2: Server enforcement

- [x] Task 3: Extend Postgres availability and booking creation so Baptism
  capacity is calculated from `baptismType`, enforced atomically, and
  returned in the availability response.
- [x] Task 4: Validate Mass Intention requests against the two shared time
  slots while preserving existing duplicate checks.

### Checkpoint: Server behavior

- [x] Availability correctly marks Private/Common date-times.
- [x] Concurrent Common requests cannot exceed three.
- [x] Mixed Private/Common requests at the same date-time are rejected.
- [x] Mass Intention API rejects values outside `09:00`/`10:00`.

### Phase 3: UI and verification

- [x] Task 5: Update the public booking UI to select Baptism type before
  choosing a date/time and reload availability when the type changes.
- [x] Task 6: Replace the Mass Intention free-form time input with a
  `9:00 AM`/`10:00 AM` slot selector.
- [x] Task 7: Add focused UI/API tests, run targeted tests, lint, and build.

### Checkpoint: Complete

- [x] Public Baptism flow submits and persists `baptismType`.
- [x] Private/Common availability and capacity behavior is visible and
  enforced.
- [x] Mass Intention flow only submits one of the two allowed slots.
- [x] Full tests and production build pass.
- [x] Changed files pass ESLint.
- [ ] Full repository lint remains blocked by a pre-existing unused `_args`
  in `src/auth/postgres-admin-bootstrap.test.ts`.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Existing Baptism bookings have no `baptismType` | Capacity calculation could misclassify old records. | Treat missing values as `Private` for backward compatibility. |
| Concurrent Common requests race past the limit | More than three bookings could be created. | Perform the count and insert in one transaction with a keyed Postgres lock. |
| Availability and create-time rules drift | UI may show a slot that API rejects. | Share pure rules and use the same rule in availability and booking creation. |
| The type field is added to the database but not the seed | Fresh environments may miss the field. | Update both the Supabase migration and `seed-service-catalog.sql`. |
| Mass Intention slot list changes later | Hard-coded UI/API values can drift. | Export the allowed slots from shared server rules and consume them in both paths. |

## Open Questions

- None for the confirmed behavior. Private/Common are mutually exclusive at a
  date/time; Common allows three appointments per time.
