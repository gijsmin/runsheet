import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ChevronRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react";
import type { AttendeeDetailRelatedEditing } from "../attendee-detail-actions";
import { BlockHeader, Surface } from "../attendee-detail-page-blocks";
import type { AttendeeDetailData } from "../attendee-detail-view-model";
import { EmptyState } from "./section-empty-state";

export const RelatedSection = ({
  data,
  relatedEditing,
  className,
}: {
  data: AttendeeDetailData;
  relatedEditing?: AttendeeDetailRelatedEditing | undefined;
  className?: string;
}) => {
  const t = useTranslation();
  const isEmpty = data.related.length === 0;
  // Show the Add button in Storybook (no context) and when permitted.
  const showAdd = !relatedEditing || relatedEditing.canManage;
  const addButton = (
    <Button size="xs" variant="outline" onClick={relatedEditing?.onAdd}>
      <UserPlusIcon className="size-3" aria-hidden="true" />
      {t("attendees.detail.page.addRelated")}
    </Button>
  );
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title={t("attendees.overview.relatedTitle")}
        count={data.related.length || undefined}
        action={isEmpty || !showAdd ? undefined : addButton}
      />
      {isEmpty ? (
        <EmptyState
          label={t("attendees.related.emptyTitle")}
          actionLabel={t("attendees.detail.page.addRelated")}
          icon="user-plus"
          onAction={showAdd ? relatedEditing?.onAdd : undefined}
        />
      ) : (
        <Surface>
          {data.related.map((related) => (
            <div
              key={related.id}
              className="grid grid-cols-[1fr_auto] items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-hover [&+&]:border-border-1 [&+&]:border-t"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-foreground">
                  {related.name}
                </div>
                <div className="mt-0.5 truncate text-or text-text-3">
                  <span className="text-text-2">{related.relation}</span> ·{" "}
                  {related.meta.join(" · ")}
                </div>
              </div>
              {relatedEditing?.canManage ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-text-3 hover:text-foreground"
                        disabled={relatedEditing.busyId === related.id}
                        aria-label={t("attendees.related.manageAria", {
                          name: related.name,
                        })}
                      />
                    }
                  >
                    <MoreHorizontalIcon
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => relatedEditing.onEdit(related)}
                    >
                      <PencilIcon className="size-3.5" aria-hidden="true" />
                      {t("attendees.related.edit")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => relatedEditing.onRemove(related)}
                    >
                      <Trash2Icon className="size-3.5" aria-hidden="true" />
                      {t("attendees.related.remove")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <ChevronRightIcon
                  className="size-3.5 text-text-4"
                  aria-hidden
                />
              )}
            </div>
          ))}
        </Surface>
      )}
    </section>
  );
};
