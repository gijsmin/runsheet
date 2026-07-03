import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { useMyActiveSessions } from "@/modules/account/api/use-my-active-sessions";
import { useRevokeAllOtherSessions } from "@/modules/account/api/use-revoke-all-other-sessions";
import { useRevokeSession } from "@/modules/account/api/use-revoke-session";
import { SessionRow } from "@/modules/account/components/session-row";
import {
  canRevokeSessionRow,
  formatActiveSessionCount,
  formatSessionRow,
} from "@/modules/account/lib/format-session-row";
import { mapSessionError } from "@/modules/account/lib/session-error-map";

/** Account dialog Sessions tab for current active auth sessions. */
export const SessionsTab = () => {
  const t = useTranslation();
  const { sessions, fetching, error, refetch } = useMyActiveSessions();
  const { revokeSession, fetching: revokeSessionFetching } = useRevokeSession();
  const { revokeAllOtherSessions, fetching: revokeAllOtherSessionsFetching } =
    useRevokeAllOtherSessions();
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(
    null,
  );
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);
  const revokeButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const signOutAllButtonRef = useRef<HTMLButtonElement>(null);
  const countId = "account-sessions-count";
  const otherSessions = sessions.filter(canRevokeSessionRow);

  const rowCopy = useMemo(
    () => ({
      unknownDevice: t("account.sessions.unknownDevice"),
      unknownIpAddress: t("account.sessions.unknownLocation"),
      currentActivity: t("account.sessions.activeNow"),
      signedInPrefix: t("account.sessions.signedInPrefix"),
      expiresPrefix: t("account.sessions.expiresPrefix"),
    }),
    [t],
  );

  const rows = useMemo(
    () => sessions.map((session) => formatSessionRow(session, rowCopy)),
    [rowCopy, sessions],
  );

  const focusAfterRevoke = (sessionId: string) => {
    const ids = otherSessions.map((session) => session.id);
    const targetIndex = ids.indexOf(sessionId);
    const remainingIds = ids.filter((id) => id !== sessionId);
    const nextId =
      remainingIds[targetIndex] ?? remainingIds[targetIndex - 1] ?? null;
    window.setTimeout(() => {
      if (nextId) {
        revokeButtonRefs.current.get(nextId)?.focus();
        return;
      }
      signOutAllButtonRef.current?.focus();
    }, 0);
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingSessionId(sessionId);
    try {
      await revokeSession(sessionId);
      toast.success(t("account.sessions.revokeSuccess"));
      focusAfterRevoke(sessionId);
    } catch (err) {
      toast.error(t(mapSessionError(coerceAppError(err))));
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    try {
      await revokeAllOtherSessions();
      setConfirmAllOpen(false);
      toast.success(t("account.sessions.revokeAllOthersSuccess"));
      signOutAllButtonRef.current?.focus();
    } catch (err) {
      toast.error(t(mapSessionError(coerceAppError(err))));
    }
  };

  const isMutating = revokeSessionFetching || revokeAllOtherSessionsFetching;
  const hasOtherSessions = otherSessions.length > 0;

  return (
    <section
      aria-labelledby="account-sessions-heading"
      className="space-y-5 px-7 py-6"
    >
      <header className="space-y-1">
        <h2
          id="account-sessions-heading"
          className="text-heading font-semibold leading-7 tracking-tight text-foreground"
        >
          {t("account.tabs.sessions.label")}
        </h2>
        <p className="text-xs leading-5 text-text-3">
          {t("account.tabs.sessions.subtitle")}
        </p>
      </header>

      <div className="space-y-3">
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p id={countId} className="text-sm font-medium text-foreground">
            {formatActiveSessionCount(sessions.length, {
              one: t("account.sessions.activeCountOne"),
              other: t("account.sessions.activeCountOther"),
            })}
          </p>
          {hasOtherSessions ? (
            <Button
              ref={signOutAllButtonRef}
              type="button"
              variant="outline"
              size="sm"
              disabled={isMutating}
              onClick={() => setConfirmAllOpen(true)}
            >
              {t("account.sessions.revokeAllOthers")}
            </Button>
          ) : null}
        </div>

        {error ? (
          <AlertMessage title={t("account.sessions.errors.loadFailed")}>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              onClick={() => refetch()}
            >
              {t("account.sessions.errors.retry")}
            </Button>
          </AlertMessage>
        ) : null}

        {fetching && sessions.length === 0 ? (
          <SessionListSkeleton />
        ) : sessions.length === 0 ? (
          <AlertMessage title={t("account.sessions.empty.title")}>
            <span className="mr-2">{t("account.sessions.empty.body")}</span>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              onClick={() => refetch()}
            >
              {t("account.sessions.errors.retry")}
            </Button>
          </AlertMessage>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
            {/* biome-ignore lint/a11y/noRedundantRoles: 0012 requires an explicit list role for this session list. */}
            <ul role="list" aria-describedby={countId}>
              {rows.map((row) => (
                <SessionRow
                  key={row.id}
                  row={row}
                  isRevoking={revokingSessionId === row.id}
                  registerRevokeButton={(node) => {
                    if (node) {
                      revokeButtonRefs.current.set(row.id, node);
                    } else {
                      revokeButtonRefs.current.delete(row.id);
                    }
                  }}
                  onRevoke={() => void handleRevokeSession(row.id)}
                />
              ))}
            </ul>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmAllOpen}
        onOpenChange={(next) => {
          if (!next) setConfirmAllOpen(false);
        }}
        title={t("account.sessions.confirm.signOutAllOthers.title")}
        description={t("account.sessions.confirm.signOutAllOthers.body")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("account.sessions.revokeAllOthers")}
        confirming={revokeAllOtherSessionsFetching}
        onConfirm={() => void handleRevokeAllOtherSessions()}
      />
    </section>
  );
};

const SessionListSkeleton = () => (
  <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
    {Array.from({ length: 3 }).map((_, index) => (
      <div
        // Static skeleton rows: index is stable for this fixed placeholder set.
        key={index}
        className="flex items-center gap-3 border-border-1 border-b px-4 py-4 last:border-b-0"
      >
        <Skeleton className="size-9 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-44 max-w-full" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
    ))}
  </div>
);
