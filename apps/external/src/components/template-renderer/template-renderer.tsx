import { PoweredByRunsheet } from "@/components/powered-by-runsheet";
import type { TemplateRenderModel } from "./model";
import { Blocks } from "./nodes";
import { templateContentStyle, templateRootStyle } from "./style";

export const TemplateRenderer = ({ model }: { model: TemplateRenderModel }) => (
  <div className="tpl-root" style={templateRootStyle(model.style)}>
    <main className="tpl-card" style={templateContentStyle(model.style)}>
      <div className="tpl-doc">
        <Blocks content={model.content} />
      </div>
    </main>
    <footer
      className="tpl-footer"
      style={{
        maxWidth: `${model.style.contentWidth}px`,
      }}
    >
      <PoweredByRunsheet />
    </footer>
  </div>
);
