import { LitElement, customElement, html } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { wordsmithSectionPath } from "../services/section-path.js";

/** Opening the Wordsmith section with nothing chosen in its sidebar goes straight to Scan. */
@customElement("wordsmith-landing")
export class WordsmithLandingElement extends UmbElementMixin(LitElement) {
  override connectedCallback(): void {
    super.connectedCallback();
    history.replaceState(null, "", `${wordsmithSectionPath(location.pathname)}/workspace/wordsmith-scan/scan`);
  }

  override render() {
    return html`<uui-loader></uui-loader>`;
  }
}

export default WordsmithLandingElement;

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-landing": WordsmithLandingElement;
  }
}
