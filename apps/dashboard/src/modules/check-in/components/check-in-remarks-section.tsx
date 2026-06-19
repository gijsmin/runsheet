import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

export type CheckInRemarkView = {
  id: string;
  author: string;
  role: string | null;
  time: string;
  body: string;
};

type Props = {
  remarks: CheckInRemarkView[];
  canAdd: boolean;
  busy: boolean;
  onAdd: (body: string) => Promise<boolean>;
};

/** Team remarks feed for the selected attendee, with a compact add composer. */
export const CheckInRemarksSection = ({
  remarks,
  canAdd,
  busy,
  onAdd,
}: Props) => {
  const t = useTranslation();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const submit = async () => {
    const body = draft.trim();
    if (!body) return;
    if (await onAdd(body)) {
      setDraft("");
      setAdding(false);
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold text-[10.5px] text-text-2 uppercase tracking-wide">
        {t("events.checkIn.remarks.title")}
      </h3>

      {remarks.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {remarks.map((remark) => (
            <article
              key={remark.id}
              className="rounded-lg border border-border-1 bg-background px-3 py-2"
            >
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-foreground">
                  {remark.author}
                </span>
                {remark.role && (
                  <span className="text-text-3">· {remark.role}</span>
                )}
                <span className="text-text-4">·</span>
                <span className="text-text-3">{remark.time}</span>
              </div>
              <p className="mt-1 text-[12px] text-text-2 leading-relaxed">
                {remark.body}
              </p>
            </article>
          ))}
        </div>
      )}

      {remarks.length === 0 && !adding && (
        <p className="text-[11.5px] text-text-3 italic">
          {t("events.checkIn.remarks.empty")}
        </p>
      )}

      {canAdd &&
        (adding ? (
          <div className="flex flex-col gap-2">
            <Textarea
              autoFocus
              rows={3}
              value={draft}
              placeholder={t("events.checkIn.remarks.placeholder")}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  void submit();
                }
                if (event.key === "Escape") {
                  setAdding(false);
                  setDraft("");
                }
              }}
            />
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] text-text-3">
                {t("events.checkIn.remarks.hint")}
              </span>
              <span className="flex-1" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
              >
                {t("events.checkIn.remarks.cancel")}
              </Button>
              <Button
                size="sm"
                onClick={() => void submit()}
                disabled={busy || draft.trim().length === 0}
              >
                {t("events.checkIn.remarks.save")}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full border border-border-2 border-dashed font-normal text-text-2"
            onClick={() => setAdding(true)}
          >
            <PlusIcon className="size-3.5" />
            {t("events.checkIn.remarks.add")}
          </Button>
        ))}
    </section>
  );
};
