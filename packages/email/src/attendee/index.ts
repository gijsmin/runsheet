import type { TemplateRenderModel } from "@runsheet/template-renderer";
import { createElement } from "react";
import { render } from "react-email";
import { stripReactRenderArtifacts } from "../react-artifacts";
import { AttendeeEmailDocument } from "./components";

export { renderAttendeeEmailText } from "./text";

/** Renders the resolved attendee-email model to a React Email HTML document. */
export const renderAttendeeEmailHtml = async (
  model: TemplateRenderModel,
): Promise<string> =>
  stripReactRenderArtifacts(
    await render(createElement(AttendeeEmailDocument, { model }), {
      pretty: false,
    }),
  );
