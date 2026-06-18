import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";

/** Logo + title + subtitle block shown above auth forms, outside <Form>. */
export const AuthHeader = ({
  title,
  subtitle,
  showMark = false,
}: {
  title: string;
  subtitle: string;
  showMark?: boolean;
}) => (
  <div className="flex flex-col">
    {showMark ? (
      <RunsheetMark size="md" className="mb-5 hidden sm:inline-flex" />
    ) : null}
    <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
      {title}
    </h1>
    <p className="mt-2 mb-5 text-sm leading-body text-text-3">{subtitle}</p>
  </div>
);
