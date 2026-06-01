# Task Generation Flow

## When to use

Use only after a spec is accepted/final and has no unresolved implementation-blocking questions.

## Pre-flight

- Read the accepted spec end-to-end.
- Read every referenced product and domain doc.
- Read related prior specs and task directories.
- Confirm the spec slug and number.

## Step 1 - Stability check

Owner: task-planner.

Refuse task planning if:

- the spec is still draft/in-review
- open questions affect implementation
- permissions are unclear
- data model impact is unclear
- acceptance criteria are not testable

## Step 2 - Create task directory

Create `docs/tasks/<NNNN>-<slug>/`. The task directory slug must match the spec slug exactly.

## Step 3 - Create ordered task files

Use:

- `01-<topic>.md`
- `02-<topic>.md`
- `03-<topic>.md`
- and so on

Use `00-<topic>.md` only for a pre-implementation alignment task, matching the existing precedent in `docs/tasks/0004-files-and-media/00-spec-and-domain-alignment.md`.

Each task file must include:

- linked spec section
- goal
- context
- scope
- non-scope
- dependencies
- implementation notes
- likely files or modules touched
- acceptance checklist
- test plan
- permission keys touched, if any
- activity log entries written, if any
- cross-doc citations or source paths
- handoff notes

## Step 4 - Create task README

Create `docs/tasks/<NNNN>-<slug>/README.md`. Include:

- feature overview
- ordered task list
- dependency graph
- recommended implementation sequence
- suggested PR cadence
- completion checklist

## Quality bar

Every task must be:

- independently testable
- independently reviewable
- scoped to one clear goal
- free of unresolved questions
- ordered after dependencies
- aligned with the accepted spec
