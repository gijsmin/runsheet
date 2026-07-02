import { PoweredByRunsheet } from "@/components/powered-by-runsheet";
import type { TemplateRenderModel } from "./model";
import { Blocks } from "./nodes";
import { templateContentStyle, templateRootStyle } from "./style";

export const TemplateRenderer = ({ model }: { model: TemplateRenderModel }) => (
  <div
    className="min-h-dvh w-full px-0 pt-0 pb-0 sm:px-3 sm:pt-6"
    style={templateRootStyle(model.style)}
  >
    <main
      className="mx-auto w-full overflow-hidden border-y sm:rounded-[var(--tpl-radius)] sm:border sm:shadow-[0_1px_2px_rgba(16,24,40,0.04),0_18px_44px_-16px_rgba(16,24,40,0.16)]"
      style={templateContentStyle(model.style)}
    >
      <div className="p-6 sm:p-8">
        <Blocks content={model.content} />
      </div>
    </main>
    <footer
      className="mx-auto w-full py-6 text-center text-[12.5px]"
      style={{
        maxWidth: `${model.style.contentWidth}px`,
        color: "var(--tpl-muted)",
      }}
    >
      <PoweredByRunsheet />
    </footer>
  </div>
);
