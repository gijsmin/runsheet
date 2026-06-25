import { Blocks } from "./blocks";
import type { BriefingModel } from "./model";
import {
  briefingContentStyle,
  briefingContentWidth,
  briefingRootStyle,
} from "./style";

/**
 * The shared, presentational briefing renderer (spec 0037, task 07). A pure
 * function of the resolved {@link BriefingModel}: a centered white content box
 * (max-width from the style config, default 720px) on a configurable outer
 * background, with a "Powered by Runsheet" footer beneath. Mobile-first single
 * column. No data fetching, no `dangerouslySetInnerHTML`; unsupported node
 * kinds are skipped defensively in {@link Blocks}.
 *
 * Consumed by `apps/external` and the dashboard internal preview, so it must
 * not depend on any dashboard/router/auth code.
 */
export const BriefingRenderer = ({ model }: { model: BriefingModel }) => (
  <div
    className="min-h-dvh w-full px-4 py-8 sm:py-14"
    style={briefingRootStyle(model.style)}
  >
    <main
      className="mx-auto w-full overflow-hidden border"
      style={briefingContentStyle(model.style)}
    >
      <div className="p-6 sm:p-8">
        <Blocks content={model.content} />
      </div>
    </main>
    <footer
      className="mx-auto mt-6 w-full text-center text-xs"
      style={{
        maxWidth: `${briefingContentWidth(model.style)}px`,
        color: "var(--bf-muted)",
      }}
    >
      Powered by Runsheet
    </footer>
  </div>
);
