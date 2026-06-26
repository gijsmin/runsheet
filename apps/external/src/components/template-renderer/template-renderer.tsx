import { PoweredByRunsheet } from "@/components/powered-by-runsheet";
import type { TemplateRenderModel } from "./model";
import { Blocks } from "./nodes";
import {
  templateContentStyle,
  templateContentWidth,
  templateRootStyle,
} from "./style";

/**
 * The app-local, presentational template renderer (spec 0037). A pure function
 * of the resolved {@link TemplateRenderModel}: a centered white content box (max-width
 * from the style config, default 720px) on a configurable outer background, with
 * a "Powered by Runsheet" footer beneath. Mobile-first single column. No data
 * fetching, no `dangerouslySetInnerHTML`; unsupported node kinds are skipped
 * defensively in {@link Blocks}.
 *
 * Lives in `apps/external` (the only consumer); depends on no dashboard, router,
 * or auth code — only React + the local `cn` and a few lucide icons.
 */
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
        maxWidth: `${templateContentWidth(model.style)}px`,
        color: "var(--tpl-muted)",
      }}
    >
      <PoweredByRunsheet />
    </footer>
  </div>
);
