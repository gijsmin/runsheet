import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { PencilIcon, Trash2Icon } from "lucide-react";
import type { ChangeEvent, RefObject } from "react";

type ImageUploadControlProps = {
  inputId: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  triggerButtonRef: RefObject<HTMLButtonElement | null>;
  imageUrl?: string | null | undefined;
  fallbackMark: string;
  changeLabel: string;
  removeLabel: string;
  busy: boolean;
  disabled: boolean;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
};

export const ImageUploadControl = ({
  inputId,
  fileInputRef,
  triggerButtonRef,
  imageUrl,
  fallbackMark,
  changeLabel,
  removeLabel,
  busy,
  disabled,
  onFileChange,
  onRemove,
}: ImageUploadControlProps) => (
  <div className="flex w-full items-center gap-2 md:ml-auto md:max-w-75 md:justify-end">
    <input
      ref={fileInputRef}
      id={inputId}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="sr-only"
      disabled={disabled}
      onChange={onFileChange}
    />
    <Button
      ref={triggerButtonRef}
      type="button"
      variant="default"
      aria-label={changeLabel}
      title={changeLabel}
      disabled={disabled}
      onClick={() => fileInputRef.current?.click()}
      className="group relative size-11 overflow-hidden rounded-lg bg-brand p-0 text-settings-subtitle font-semibold tracking-normal text-primary-foreground transition-[box-shadow,transform] hover:bg-brand hover:ring-3 hover:ring-brand-soft focus-visible:ring-3 focus-visible:ring-brand-soft active:scale-[0.97]"
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="size-full object-cover"
          draggable={false}
        />
      ) : (
        <span className="transition-opacity group-hover:opacity-20 group-focus-visible:opacity-20">
          {fallbackMark}
        </span>
      )}
      <span className="absolute inset-0 grid place-items-center bg-foreground/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {busy ? (
          <Spinner aria-hidden="true" className="text-primary-foreground" />
        ) : (
          <PencilIcon
            aria-hidden="true"
            className="size-5 text-primary-foreground"
          />
        )}
      </span>
    </Button>
    {imageUrl ? (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={removeLabel}
        title={removeLabel}
        disabled={disabled}
        onClick={onRemove}
        className="size-9"
      >
        <Trash2Icon aria-hidden="true" className="size-4" />
      </Button>
    ) : null}
  </div>
);
