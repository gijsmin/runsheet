import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useEmailPreferences } from "@/modules/account/api/use-email-preferences";
import { useUpdateEmailPreferences } from "@/modules/account/api/use-update-email-preferences";
import {
  applyOptimisticEmailPreference,
  buildEmailPreferenceMutationEntries,
  type EmailPreferenceRow,
  groupEmailPreferences,
  reconcileEmailPreferences,
  rollbackEmailPreference,
} from "@/modules/account/lib/email-preferences-state";

const TYPE_COPY_KEYS = {
  "system.workspace_invitation": {
    label: "account.emailPreferences.types.system.workspaceInvitation.label",
    description:
      "account.emailPreferences.types.system.workspaceInvitation.description",
  },
  "system.workspace_ready": {
    label: "account.emailPreferences.types.system.workspaceReady.label",
    description:
      "account.emailPreferences.types.system.workspaceReady.description",
  },
  "system.workspace_deactivated": {
    label: "account.emailPreferences.types.system.workspaceDeactivated.label",
    description:
      "account.emailPreferences.types.system.workspaceDeactivated.description",
  },
  "system.forgot_password": {
    label: "account.emailPreferences.types.system.forgotPassword.label",
    description:
      "account.emailPreferences.types.system.forgotPassword.description",
  },
  "system.password_changed": {
    label: "account.emailPreferences.types.system.passwordChanged.label",
    description:
      "account.emailPreferences.types.system.passwordChanged.description",
  },
  "system.email_verification": {
    label: "account.emailPreferences.types.system.emailVerification.label",
    description:
      "account.emailPreferences.types.system.emailVerification.description",
  },
  "system.google_identity_linked": {
    label: "account.emailPreferences.types.system.googleIdentityLinked.label",
    description:
      "account.emailPreferences.types.system.googleIdentityLinked.description",
  },
  "system.google_identity_unlinked": {
    label: "account.emailPreferences.types.system.googleIdentityUnlinked.label",
    description:
      "account.emailPreferences.types.system.googleIdentityUnlinked.description",
  },
} as const;

const CATEGORY_LABEL_KEYS = {
  SECURITY: "account.emailPreferences.categories.SECURITY",
  WORKSPACE: "account.emailPreferences.categories.WORKSPACE",
  BILLING: "account.emailPreferences.categories.BILLING",
  PRODUCT: "account.emailPreferences.categories.PRODUCT",
} as const;

const UNKNOWN_TYPE_COPY_KEYS = {
  label: "account.emailPreferences.types.unknown.label",
  description: "account.emailPreferences.types.unknown.description",
} as const;

/** Account dialog Notifications tab for transactional email preferences. */
export const NotificationsTab = () => {
  const t = useTranslation();
  const { preferences, fetching, error, refetch } = useEmailPreferences();
  const { mutate } = useUpdateEmailPreferences();
  const [rows, setRows] = useState<EmailPreferenceRow[]>([]);
  const [pendingTypes, setPendingTypes] = useState<string[]>([]);

  useEffect(() => {
    if (pendingTypes.length === 0) {
      setRows(preferences.map((preference) => ({ ...preference })));
    }
  }, [pendingTypes.length, preferences]);

  const groups = useMemo(() => groupEmailPreferences(rows), [rows]);
  const pendingSet = useMemo(() => new Set(pendingTypes), [pendingTypes]);

  const toggleRow = async (row: EmailPreferenceRow, enabled: boolean) => {
    if (row.mandatory || pendingSet.has(row.emailType)) return;
    const previous = row;
    const entries = buildEmailPreferenceMutationEntries(row, enabled);
    if (entries.length === 0) return;

    setPendingTypes((current) => [...current, row.emailType]);
    setRows((current) =>
      applyOptimisticEmailPreference(current, row.emailType, enabled),
    );
    try {
      const returned = await mutate({ preferences: entries });
      if (returned) {
        setRows((current) =>
          reconcileEmailPreferences(current, returned as EmailPreferenceRow[]),
        );
      }
      toast.success(t("account.emailPreferences.updateSuccess"));
    } catch {
      setRows((current) => rollbackEmailPreference(current, previous));
      toast.error(t("account.emailPreferences.updateError"));
    } finally {
      setPendingTypes((current) =>
        current.filter((emailType) => emailType !== row.emailType),
      );
    }
  };

  return (
    <section
      aria-labelledby="account-notifications-heading"
      className="space-y-5 px-7 py-6"
    >
      <header className="space-y-1">
        <h2
          id="account-notifications-heading"
          className="text-heading font-semibold leading-7 tracking-tight text-foreground"
        >
          {t("account.emailPreferences.title")}
        </h2>
        <p className="text-xs leading-5 text-text-3">
          {t("account.emailPreferences.subtitle")}
        </p>
      </header>

      {error ? (
        <AlertMessage title={t("account.emailPreferences.errors.loadFailed")}>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={() => refetch()}
          >
            {t("account.emailPreferences.retry")}
          </Button>
        </AlertMessage>
      ) : null}

      {fetching && rows.length === 0 ? (
        <EmailPreferencesSkeleton
          label={t("account.emailPreferences.loading")}
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.category} className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase text-text-4">
                {t(CATEGORY_LABEL_KEYS[group.category])}
              </h3>
              <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
                {group.rows.map((row) => (
                  <PreferenceRow
                    key={row.emailType}
                    row={row}
                    pending={pendingSet.has(row.emailType)}
                    onToggle={(enabled) => void toggleRow(row, enabled)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
};

const PreferenceRow = ({
  row,
  pending,
  onToggle,
}: {
  row: EmailPreferenceRow;
  pending: boolean;
  onToggle: (enabled: boolean) => void;
}) => {
  const t = useTranslation();
  const keys =
    TYPE_COPY_KEYS[row.emailType as keyof typeof TYPE_COPY_KEYS] ??
    UNKNOWN_TYPE_COPY_KEYS;
  const labelId = `email-preference-${sanitizeId(row.emailType)}-label`;
  const descriptionId = `${labelId}-description`;

  return (
    <div className="flex items-start gap-4 border-border-1 border-b px-4 py-4 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p id={labelId} className="text-sm font-medium text-foreground">
            {t(keys.label, { emailType: row.emailType })}
          </p>
          {row.mandatory ? (
            <Badge variant="secondary">
              {t("account.emailPreferences.requiredBadge")}
            </Badge>
          ) : null}
        </div>
        <p id={descriptionId} className="text-xs leading-5 text-text-3">
          {t(keys.description, { emailType: row.emailType })}
          {row.mandatory ? (
            <span className="sr-only">
              {" "}
              {t("account.emailPreferences.requiredDescription")}
            </span>
          ) : null}
        </p>
      </div>
      <Switch
        checked={row.enabled}
        disabled={row.mandatory || pending}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        onCheckedChange={(checked) => onToggle(checked === true)}
      />
    </div>
  );
};

const EmailPreferencesSkeleton = ({ label }: { label: string }) => (
  <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
    <span className="sr-only">{label}</span>
    {Array.from({ length: 4 }).map((_, index) => (
      <div
        key={index}
        className="flex items-center gap-4 border-border-1 border-b px-4 py-4 last:border-b-0"
      >
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-48 max-w-full" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </div>
        <Skeleton className="h-5 w-9 rounded-full" />
      </div>
    ))}
  </div>
);

const sanitizeId = (value: string): string =>
  value.replace(/[^a-z0-9_-]/gi, "-");
