import * as React from "react";
import {
  Caption,
  Eyebrow,
  FooterBand,
  MetadataTable,
  Subtitle,
  Title,
} from "../components";
import { formatShortDate } from "../format";
import { BaseLayout } from "../layout/base-layout";
import { previewData } from "../preview/preview-data";
import type { TemplateInput } from "../schemas";
import { createTranslator } from "../translate";

type Props = TemplateInput<"system.workspace_deactivated.v1">;

const WorkspaceDeactivatedEmail = ({
  workspaceName,
  deactivatedByName,
  deactivatedAt,
  locale,
}: Props): React.ReactElement => {
  const t = createTranslator(locale);

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.workspaceDeactivated.preview", { workspaceName })}
      footerBand={
        <FooterBand>{t("email.workspaceDeactivated.footerBand")}</FooterBand>
      }
    >
      <Eyebrow>{t("email.workspaceDeactivated.eyebrow")}</Eyebrow>
      <Title>{t("email.workspaceDeactivated.title", { workspaceName })}</Title>
      <Subtitle>
        {t("email.workspaceDeactivated.subtitle", { workspaceName })}
      </Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.workspaceDeactivated.metaWorkspace"),
            value: workspaceName,
          },
          {
            label: t("email.workspaceDeactivated.metaDeactivatedBy"),
            value: deactivatedByName,
          },
          {
            label: t("email.workspaceDeactivated.metaWhen"),
            value: formatShortDate(deactivatedAt, locale),
          },
        ]}
      />
      <Caption>{t("email.workspaceDeactivated.hint")}</Caption>
    </BaseLayout>
  );
};

WorkspaceDeactivatedEmail.PreviewProps = {
  ...previewData["system.workspace_deactivated.v1"],
  locale: "en" as const,
};

export default WorkspaceDeactivatedEmail;
