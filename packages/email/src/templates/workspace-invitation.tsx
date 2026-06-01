import { translate } from "@runsheet/i18n";
import * as React from "react";
import {
  CtaButton,
  Eyebrow,
  FallbackLink,
  FooterBand,
  MetadataTable,
  Subtitle,
  Title,
} from "../components";
import { formatRelativeFromNow, formatShortDate } from "../format";
import { BaseLayout } from "../layout/base-layout";
import { previewData } from "../preview/preview-data";
import type { TemplateInput } from "../schemas";

type Props = TemplateInput<"system.workspace_invitation.v1">;

const WorkspaceInvitationEmail = ({
  inviterName,
  inviterEmail,
  workspaceName,
  roleName,
  roleDescription,
  inviteUrl,
  expiresAt,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);

  const expiresIn = formatRelativeFromNow(expiresAt, locale);
  const expiresDate = formatShortDate(expiresAt, locale);
  const expiresValue = t("email.workspaceInvitation.metaExpiresValue", {
    date: expiresDate,
    relative: expiresIn,
  });
  const roleValue = roleDescription
    ? t("email.workspaceInvitation.metaRoleValue", {
        roleName,
        roleDescription,
      })
    : t("email.workspaceInvitation.metaRoleValueNoDescription", { roleName });

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.workspaceInvitation.preview", { expiresIn })}
      footerBand={
        <FooterBand>{t("email.workspaceInvitation.hint")}</FooterBand>
      }
    >
      <Eyebrow>{t("email.workspaceInvitation.eyebrow")}</Eyebrow>
      <Title>{t("email.workspaceInvitation.title", { workspaceName })}</Title>
      <Subtitle>
        {t("email.workspaceInvitation.subtitle", { inviterName })}
      </Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.workspaceInvitation.metaInvitedBy"),
            value: t("email.workspaceInvitation.metaInvitedByValue", {
              inviterName,
              inviterEmail,
            }),
          },
          {
            label: t("email.workspaceInvitation.metaWorkspace"),
            value: workspaceName,
          },
          {
            label: t("email.workspaceInvitation.metaRole"),
            value: roleValue,
          },
          {
            label: t("email.workspaceInvitation.metaExpires"),
            value: expiresValue,
          },
        ]}
      />
      <CtaButton href={inviteUrl}>
        {t("email.workspaceInvitation.cta")}
      </CtaButton>
      <FallbackLink href={inviteUrl} locale={locale} />
    </BaseLayout>
  );
};

WorkspaceInvitationEmail.PreviewProps = {
  ...previewData["system.workspace_invitation.v1"],
  locale: "en" as const,
};

export default WorkspaceInvitationEmail;
