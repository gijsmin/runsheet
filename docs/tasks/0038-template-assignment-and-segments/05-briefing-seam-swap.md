# 05. Briefing seam swap (0038A)

## Objective

Route 0037's briefing resolution through `resolveTemplate` by replacing **only the body** of the single
seam — preserving its public signature + `ResolveTemplateResult` shape so the render orchestrator,
external endpoint, render model, and `apps/external` are unchanged. `template_assignments` is the only
source; there is **no legacy fallback**.

## Scope

1. Swap the body of `resolveBriefingTemplateForAttendee` to delegate to `resolveTemplate(...)` with `includeEventDefault:false`.
2. Map the result onto the existing `ResolveTemplateResult` (`ok`/`no_template`/`unavailable_logged`).
3. Resolution-source logging (no secrets); **no `FEATURE_LEGACY_FALLBACK`, no `legacy_column`**.

## Files likely touched

- `apps/api/src/modules/briefing/render/resolve-template.ts` (**body only**).

## Implementation steps

1. Keep the exported signature `resolveBriefingTemplateForAttendee(repos, { guestlist, eventId }): Promise<ResolveTemplateResult>` **unchanged**.
2. New body: `resolveTemplate(repos, { workspaceId: guestlist.workspaceId, eventId, templateType:'briefing_page', guestlistId: guestlist.id, includeEventDefault:false })`.
3. Translate: usable template → `{ kind:'ok', template }`; `source:'none'` → `{ kind:'no_template' }`; unusable assignment → `{ kind:'unavailable_logged', reason, templateId }` (preserve the admin-alert seam shape).
4. Emit the resolution `source` (`guestlist|event_default|disabled|unusable_assignment_fallthrough|none`) — **no `access_key`, no secrets, no `legacy_column`**.
5. Do **not** touch `index.ts`, the endpoint, the render model, or `apps/external`.

## Acceptance criteria

- [ ] Seam **public signature + `ResolveTemplateResult` shape unchanged**; `index.ts` untouched.
- [ ] Resolution uses `template_assignments` only — **no legacy fallback**, no `briefing_template_id` read.
- [ ] Event-default is **not** consulted for briefing (`includeEventDefault:false`).
- [ ] Resolution source logged without secrets and without `legacy_column`.

## Tests

- Covered in task 08 (integration: 0037 behavior preserved via assignments, event-default excluded; unit: result mapping).

## Dependencies

- **Depends on:** 03. **Blocks:** 04 (removes the column read this seam used to perform), 08.

## Non-goals

- Enabling event-default (OQ-A); endpoint/render-model/`apps/external` changes; segment resolution (0038C).
- Any legacy fallback or compat path.

## Safety checks

- **Body-only swap** — never change the seam signature, return shape, or the 0037 external contract.
- **No legacy fallback / no `legacy_column`**; never read `briefing_template_id`.
- **Event-default excluded** for briefing; no toggle that could enable it.
- Never log `access_key` or any secret.
