# Add notes to an incident's timeline

## Context

The timeline only records events the server creates itself (created, updated, status changed). This adds `POST /api/incidents/:id/notes` so a person can add their own entry.

Out of scope: editing or deleting notes, note authors, any frontend, and any commit.

## Approach

All in `Bhavya2114/incident-tracker`, in this order:

1. `server/src/constants/incident.js`: add `'note'` to `EVENT_TYPES`. The `IncidentEvent` model already takes its allowed types from this list, so the model file does not change.
2. `server/src/middleware/validateRequest.js`: add `MAX_NOTE_LENGTH = 500` and `validateNote`. It throws `AppError(400)` unless `message` is a string of 1 to 500 characters after trimming. The limit lives here rather than in the shared event model, so automatic events are unaffected.
3. `server/src/services/incidentService.js`: add `addNote(id, message)`. It calls the existing `findIncident` (404 if missing), then returns the result of the existing `addEvent(id, 'note', message)`. The model's `trim: true` trims the saved text.
4. `server/src/controllers/incidentController.js`: add `addNote`, which responds 201 with `{ event }`, matching the `{ incident }` shape of the other endpoints.
5. `server/src/routes/incidentRoutes.js`: add `router.post('/:id/notes', allowFields('message'), validateNote, incidentController.addNote)`. The existing `router.use('/:id', validateIncidentId)` already covers invalid ids. `allowFields` rejects empty bodies and extra fields, as on the other routes.
6. `server/tests/incidents.test.js`: add tests in the existing style:
   - a note with surrounding spaces returns 201 with type `note`, the right `incidentId` and trimmed text, and appears last in the timeline
   - 1 and 500 characters are accepted, as is 500 characters plus surrounding spaces
   - missing body, missing message, empty, spaces only, non-string, 501 characters and an extra field each return 400 and save nothing
   - an invalid id returns 400; a missing incident returns 404 and saves no event
7. `README.md`: add the endpoint to the API table.

## Risks

- A note could be left behind if its incident is deleted between the lookup and the save. The existing event writes have the same non-transactional limitation, which the README notes. Not changed here.
- The API has no login, so anyone who can reach it can add notes, as with every existing endpoint.

Undo: revert these six files. No migration is needed. If notes were already saved, they would remain readable in the timeline.

## Verification

`npm --prefix server test`: all existing and new tests pass. Tests use a temporary in-memory MongoDB, not the database in `.env`. The app's existing config loads `.env` at startup as usual, but I will not open or change that file.
