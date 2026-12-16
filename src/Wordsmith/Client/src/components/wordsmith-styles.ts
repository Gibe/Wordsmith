import { css } from "@umbraco-cms/backoffice/external/lit";

/**
 * Styles shared by the Scan dashboard, the Settings dashboard, the node Grammar tab and the issues
 * table, so the same thing always looks the same. The tints match the editor underlines and the
 * hover popover: red for spelling, blue for grammar, green for style.
 */
export const wordsmithStyles = css`
  :host {
    --wordsmith-spelling-bg: #fbe0e0;
    --wordsmith-spelling-text: #8a2626;
    --wordsmith-grammar-bg: #e6f0ff;
    --wordsmith-grammar-text: #224d8f;
    --wordsmith-style-bg: #e9f8ef;
    --wordsmith-style-text: #21613c;
    --wordsmith-other-bg: #eff2f5;
    --wordsmith-other-text: #495865;
    --wordsmith-flagged: #a61b1b;
    --wordsmith-suggested: #1c7a3c;
  }

  .pill {
    display: inline-block;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.6;
    padding: 0 10px;
    text-transform: capitalize;
    white-space: nowrap;
    background: var(--wordsmith-other-bg);
    color: var(--wordsmith-other-text);
  }

  .pill--spelling {
    background: var(--wordsmith-spelling-bg);
    color: var(--wordsmith-spelling-text);
  }

  .pill--grammar {
    background: var(--wordsmith-grammar-bg);
    color: var(--wordsmith-grammar-text);
  }

  .pill--style {
    background: var(--wordsmith-style-bg);
    color: var(--wordsmith-style-text);
  }

  /* Source pills: Hunspell is the spelling engine, Umbraco.AI the grammar/style one. */
  .pill--source-hunspell {
    background: var(--wordsmith-spelling-bg);
    color: var(--wordsmith-spelling-text);
  }

  .pill--source-umbraco-ai {
    background: var(--wordsmith-grammar-bg);
    color: var(--wordsmith-grammar-text);
  }

  .status-message {
    color: var(--uui-color-text-alt, #53606c);
  }

  .status-ok {
    color: #1b6a44;
    font-weight: 600;
  }

  .status-warning {
    color: #8a4b00;
    font-weight: 600;
  }

  .error-message {
    color: var(--wordsmith-flagged);
    font-weight: 600;
  }

  .loading-message {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .loading-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    line-height: 0;
  }

  .loading-icon uui-loader-circle {
    display: block;
    margin: 0;
    font-size: 16px;
    --uui-loader-circle-size: 16px;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: var(--uui-size-space-4, 12px);
    margin-top: var(--uui-size-space-4, 12px);
  }

  .summary-card {
    border-radius: var(--uui-border-radius, 3px);
    background: var(--uui-color-surface-alt, #f3f5f7);
    padding: var(--uui-size-space-4, 12px) var(--uui-size-space-5, 16px);
  }

  .summary-label {
    display: block;
    color: var(--uui-color-text-alt, #53606c);
    font-size: 12px;
    margin-bottom: 4px;
    text-transform: uppercase;
  }

  .summary-card strong {
    font-size: var(--uui-type-h4-size, 20px);
  }

  .report-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--uui-size-space-4, 12px);
    color: var(--uui-color-text-alt, #53606c);
    font-size: 13px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--uui-size-space-3, 8px);
    align-items: center;
  }

  code {
    background: var(--uui-color-surface-alt, #f3f5f7);
    border-radius: 3px;
    padding: 0 4px;
  }
`;
