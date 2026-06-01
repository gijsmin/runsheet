# Review Flow

## Review types

There are four review types:

- QA review
- Docs consistency review
- Security permissions review
- Implementation review

Reviews are read-only by default and return structured findings. They should not rewrite artifacts unless explicitly asked.

## Report format

Every review emits:

```md
## Summary
## Findings
## Required follow-ups
## Optional improvements
```

Use severity tags inline: `[blocker]`, `[major]`, `[minor]`, `[nit]`.

Any `[blocker]` returns the artifact to its owner before the next stage.

## QA review

Owner: qa-review.

Use for:

- draft specs
- final specs
- task batches
- implementation reviews when acceptance criteria need verification

Findings grouped under:

- Testability
- Missing edge cases
- Vague requirements
- Broken flows
- Missing failure states
- Inconsistent acceptance criteria

## Docs consistency review

Owner: docs-consistency.

Use for:

- specs
- task batches
- any docs move or rewrite
- terminology-sensitive work

Findings grouped under:

- Naming
- Terminology
- Spec numbering
- Task naming
- Duplicate concepts
- File references
- Inconsistencies with existing docs

## Security permissions review

Owner: security-permissions.

Use for anything touching:

- users
- roles
- permissions
- workspace membership
- invitations
- authentication
- sessions
- tokens
- activity logs
- data isolation
- public access
- billing

Findings grouped under:

- RBAC
- Workspace isolation
- Backend permission checks
- Frontend permission-aware UI
- Self-lockout prevention
- Last-owner protection
- Invitation security
- Activity logging
- Privilege escalation risks

## Implementation review

Owner: implementation-review.

Use when a branch or PR claims to implement a spec or task.

Findings grouped under:

- Acceptance criteria coverage
- Security bugs
- Permission enforcement
- Test gaps
- Type safety
- Regressions
- Required docs updates
