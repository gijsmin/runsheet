import { translate } from "@runsheet/i18n";
import * as React from "react";
import {
  Caption,
  CtaButton,
  Eyebrow,
  StepRow,
  Subtitle,
  Title,
} from "../components";
import { BaseLayout } from "../layout/base-layout";
import { previewData } from "../preview/preview-data";
import type { TemplateInput } from "../schemas";

type Props = TemplateInput<"system.workspace_ready.v1">;

const WorkspaceReadyEmail = ({
  firstName,
  workspaceName,
  dashboardUrl,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);
  return (
    <BaseLayout locale={locale} previewText={t("email.workspaceReady.preview")}>
      <Eyebrow>{t("email.workspaceReady.eyebrow")}</Eyebrow>
      <Title>
        {t("email.workspaceReady.title", { workspaceName, firstName })}
      </Title>
      <Subtitle>{t("email.workspaceReady.subtitle")}</Subtitle>
      <StepRow
        index={t("email.workspaceReady.step1Index")}
        title={t("email.workspaceReady.step1Title")}
        description={t("email.workspaceReady.step1Body")}
      />
      <StepRow
        index={t("email.workspaceReady.step2Index")}
        title={t("email.workspaceReady.step2Title")}
        description={t("email.workspaceReady.step2Body")}
      />
      <StepRow
        index={t("email.workspaceReady.step3Index")}
        title={t("email.workspaceReady.step3Title")}
        description={t("email.workspaceReady.step3Body")}
      />
      <CtaButton href={dashboardUrl}>{t("email.workspaceReady.cta")}</CtaButton>
      <Caption>{t("email.workspaceReady.hint")}</Caption>
    </BaseLayout>
  );
};

WorkspaceReadyEmail.PreviewProps = {
  ...previewData["system.workspace_ready.v1"],
  locale: "en" as const,
};

export default WorkspaceReadyEmail;
