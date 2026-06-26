import { useTranslation } from "@runsheet/i18n";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { canManageTemplates } from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useBriefingAssignmentMutations } from "../../api/use-briefing-assignment-mutations";
import { useBriefingAssignmentsQuery } from "../../api/use-briefing-assignments-query";
import {
  type BriefingAssignmentRow,
  buildBriefingAssignmentRows,
  decideBriefingAssignment,
} from "../../lib/briefing-assignment-rows";
import { buildTemplatesPath } from "../../lib/template-routes";
import { BriefingAssignmentMatrix } from "./briefing-assignment-matrix";

/**
 * Container for the briefing-assignment matrix. Owns fetching, permission
 * gating (`event.templates.manage`), the guestlist→row derivation, and the
 * set/clear mutations; all UI lives in `BriefingAssignmentMatrix`. Permission
 * gating here is convenience — the backend stays authoritative.
 */
export const BriefingAssignmentPage = () => {
  const t = useTranslation();
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  // The templateAssignments query + mutations require event.templates.manage, so
  // access — including the read-only render in an archived event — is gated on the
  // manage permission, not template view. Mutating additionally needs an editable
  // (non-archived) event.
  const canAccessAssignments = canManageTemplates(permissions);
  const canManage = canAccessAssignments && !isArchived;

  const [{ data, error, fetching }] = useBriefingAssignmentsQuery({
    eventId: event.id,
    pause: !canAccessAssignments,
  });

  const mutations = useBriefingAssignmentMutations({ eventId: event.id });

  const rows = useMemo(() => {
    const guestlists = (data?.guestlists ?? []).map((guestlist) => ({
      id: guestlist.id,
      name: guestlist.name,
      sortOrder: guestlist.sortOrder,
    }));
    const assignments = (data?.templateAssignments ?? []).flatMap(
      (assignment) =>
        assignment.guestlist
          ? [
              {
                guestlistId: assignment.guestlist.id,
                mode: assignment.mode,
                templateId: assignment.template?.id ?? null,
                templateName: assignment.template?.name ?? null,
              },
            ]
          : [],
    );
    return buildBriefingAssignmentRows(guestlists, assignments);
  }, [data]);

  const templates = useMemo(
    () =>
      (data?.event?.templates ?? []).map((template) => ({
        id: template.id,
        name: template.name,
      })),
    [data],
  );

  const onSelect = useCallback(
    (row: BriefingAssignmentRow, value: string) => {
      const decision = decideBriefingAssignment(row, value);
      if (decision.kind === "noop") return;
      const run =
        decision.kind === "clear"
          ? mutations.clearAssignment(row.guestlistId)
          : mutations.setAssignment(row.guestlistId, decision.templateId);
      void run.catch((mutationError) =>
        toast.error(
          t(getSafeAppErrorMessageKey(coerceAppError(mutationError))),
        ),
      );
    },
    [mutations, t],
  );

  if (!canAccessAssignments) {
    return (
      <BriefingAssignmentMatrix
        rows={[]}
        templates={[]}
        canManage={false}
        fetching={false}
        hasError={false}
        pending={false}
        backHref={buildTemplatesPath(workspaceSlug, event.slug)}
        onSelect={onSelect}
      />
    );
  }

  return (
    <BriefingAssignmentMatrix
      rows={rows}
      templates={templates}
      canManage={canManage}
      fetching={fetching && data === undefined}
      hasError={error !== undefined}
      pending={mutations.fetching}
      backHref={buildTemplatesPath(workspaceSlug, event.slug)}
      onSelect={onSelect}
    />
  );
};
