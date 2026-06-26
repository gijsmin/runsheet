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
    className="min-h-dvh w-full px-4 py-8 sm:py-14"
    style={templateRootStyle(model.style)}
  >
    <main
      className="mx-auto w-full overflow-hidden border"
      style={templateContentStyle(model.style)}
    >
      <div className="p-6 sm:p-8">
        <Blocks content={model.content} />
      </div>
    </main>
    <footer
      className="mx-auto mt-6 w-full text-center text-xs"
      style={{
        maxWidth: `${templateContentWidth(model.style)}px`,
        color: "var(--tpl-muted)",
      }}
    >
      <PoweredByRunsheet />
    </footer>
  </div>
);
