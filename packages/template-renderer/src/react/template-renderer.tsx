import type { CSSProperties } from "react";
import type { TemplateRenderModel } from "../model";
import { templateContentStyle, templateRootStyle } from "../presentation";
import { cx } from "./cx";
import { Blocks } from "./nodes";
import { PoweredByRunsheet } from "./powered-by-runsheet";
import type { TemplateRendererSurface } from "./types";

export const TemplateRenderer = ({
  model,
  surface = "page",
}: {
  model: TemplateRenderModel;
  surface?: TemplateRendererSurface;
}) => (
  <div
    className={cx(
      "w-full bg-[var(--tpl-page)] font-sans text-[14px] text-[color:var(--tpl-text)] leading-[1.5] tracking-normal antialiased",
      surface === "page"
        ? "min-h-dvh min-[781px]:px-4 min-[781px]:pt-7"
        : "h-full min-h-0 overflow-auto p-4",
    )}
    style={templateRootStyle(model.style) as CSSProperties}
  >
    <main
      className="mx-auto w-full max-w-[var(--tpl-width)] overflow-hidden border-[color:var(--tpl-border)] border-y bg-[var(--tpl-content)] min-[781px]:rounded-[var(--tpl-radius)] min-[781px]:border min-[781px]:shadow-[0_1px_2px_rgba(16,24,40,0.04),0_22px_50px_-18px_rgba(16,24,40,0.18)]"
      style={templateContentStyle(model.style) as CSSProperties}
    >
      <div className="flex flex-col gap-[var(--tpl-flow-gap)] p-[var(--tpl-card-pad)] [--tpl-card-pad:24px] [--tpl-flow-gap:var(--tpl-block-gap,24px)] [--tpl-title-content-gap:16px] min-[781px]:[--tpl-card-pad:56px]">
        <Blocks content={model.content} context={{}} />
      </div>
    </main>
    <footer
      className="mx-auto w-full px-0 pt-5 pb-[26px] text-center text-[12.5px] text-[color:var(--tpl-faint)] [&_b]:text-[color:color-mix(in_srgb,var(--tpl-text)_62%,var(--tpl-faint))]"
      style={{
        maxWidth: `${model.style.contentWidth}px`,
      }}
    >
      <PoweredByRunsheet />
    </footer>
  </div>
);
