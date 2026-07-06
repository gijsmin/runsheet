import type { CSSProperties } from "react";
import type { TemplateRenderModel } from "../model";
import {
  templateBlockGapClass,
  templateCardRadiusClass,
  templateContentWidthClass,
  templateRootStyle,
} from "../presentation";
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
}) => {
  const widthClass = templateContentWidthClass(model.style.contentWidth);
  const blockGapClass = templateBlockGapClass(model.style.blockSpacing);
  return (
    <div
      className={cx(
        "w-full bg-background font-sans text-foreground text-sm leading-normal tracking-normal antialiased",
        surface === "page"
          ? "min-h-dvh md:px-4 md:pt-7"
          : "h-full min-h-0 overflow-auto p-4",
      )}
      style={templateRootStyle(model.style) as CSSProperties}
    >
      <main
        className={cx(
          "mx-auto w-full overflow-hidden border-border border-y bg-card md:border md:shadow-xl",
          widthClass,
          templateCardRadiusClass(model.style.cardRadius),
        )}
      >
        <div className={cx("flex flex-col p-6 md:p-12", blockGapClass)}>
          <Blocks
            content={model.content}
            context={{ blockSpacing: model.style.blockSpacing }}
          />
        </div>
      </main>
      <footer
        className={cx(
          "mx-auto w-full px-0 pt-5 pb-6 text-center text-muted-foreground/70 text-xs",
          widthClass,
        )}
      >
        <PoweredByRunsheet />
      </footer>
    </div>
  );
};
