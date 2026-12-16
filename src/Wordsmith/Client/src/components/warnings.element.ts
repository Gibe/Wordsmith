import { LitElement, css, customElement, html, nothing, property } from "@umbraco-cms/backoffice/external/lit";
import { UmbElementMixin } from "@umbraco-cms/backoffice/element-api";
import { describePropertyPath } from "../services/fix-locator.js";
import { groupWarnings, type WarningGroup } from "../services/scan-warnings.js";
import { wordsmithStyles } from "./wordsmith-styles.js";

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/**
 * What went wrong during a scan, kept short: warnings that failed for the same reason are shown once, with a
 * count, and the fields they affected are one click away.
 */
@customElement("wordsmith-warnings")
export class WordsmithWarningsElement extends UmbElementMixin(LitElement) {
  @property({ attribute: false })
  public warnings: Array<string> = [];

  #title(group: WarningGroup): string {
    if (group.kind === "other") {
      return group.message;
    }

    const check = group.kind === "grammar" ? "Grammar check" : "Spell check";
    return `${check} skipped for ${plural(group.fieldCount, "field")} on ${plural(group.pageCount, "page")}`;
  }

  #renderGroup(group: WarningGroup) {
    return html`
      <div class="warning">
        <uui-icon name="icon-alert"></uui-icon>
        <div class="body">
          <strong>${this.#title(group)}</strong>
          ${group.kind === "other" ? nothing : html`<p class="reason">${group.message}</p>`}
          ${group.targets.length > 0
            ? html`
                <details>
                  <summary>Show ${group.targets.length === 1 ? "which field" : "which fields"}</summary>
                  <ul>
                    ${group.targets.map((target) => html`<li>${target.page}: ${describePropertyPath(target.field)}</li>`)}
                  </ul>
                </details>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  override render() {
    const groups = groupWarnings(this.warnings);
    if (groups.length === 0) {
      return nothing;
    }

    return html`<div class="warnings" role="status">${groups.map((group) => this.#renderGroup(group))}</div>`;
  }

  static override styles = [
    wordsmithStyles,
    css`
      :host {
        display: block;
      }

      .warnings {
        display: grid;
        gap: var(--uui-size-space-3, 8px);
      }

      .warning {
        display: flex;
        gap: var(--uui-size-space-3, 8px);
        padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
        border-left: 4px solid var(--uui-color-warning, #fbd142);
        border-radius: var(--uui-border-radius, 3px);
        background: color-mix(in srgb, var(--uui-color-warning, #fbd142) 14%, var(--uui-color-surface, #fff));
      }

      uui-icon {
        flex: none;
        margin-top: 2px;
        color: var(--uui-color-warning-standalone, #9e6a00);
      }

      .body {
        min-width: 0;
      }

      .reason {
        margin: var(--uui-size-space-1, 3px) 0 0;
        font-size: 13px;
        color: var(--uui-color-text-alt, #53606c);
        overflow-wrap: anywhere;
      }

      details {
        margin-top: var(--uui-size-space-2, 6px);
        font-size: 13px;
      }

      summary {
        cursor: pointer;
        color: var(--uui-color-interactive, #1b264f);
      }

      ul {
        margin: var(--uui-size-space-2, 6px) 0 0;
        padding-left: 20px;
        max-height: 200px;
        overflow-y: auto;
      }
    `,
  ];
}

export default WordsmithWarningsElement;

declare global {
  interface HTMLElementTagNameMap {
    "wordsmith-warnings": WordsmithWarningsElement;
  }
}
