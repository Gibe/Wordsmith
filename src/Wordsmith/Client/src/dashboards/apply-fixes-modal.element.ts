import { css, customElement, html, nothing, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";
import { DocumentService, DocumentVariantStateModel, type DocumentResponseModel } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute, UmbApiError } from "@umbraco-cms/backoffice/resources";
import { groupByPage, toFixRequest, type FixChoice } from "../services/fix-basket.js";
import { applyFixesToValues, describePropertyPath, type ApplyFixesResult, type FieldChange } from "../services/fix-locator.js";
import "../components/field-change.element.js";
import { wordsmithStyles } from "../components/wordsmith-styles.js";
import type { ApplyFixesModalData, ApplyFixesModalValue } from "./apply-fixes-modal.token.js";

type PageState = "published" | "pending-changes" | "draft";

interface PublishPlan {
  /** Whether "Save and publish" will publish this page. */
  eligible: boolean;
  /** The cultures to publish: `null` for a page that doesn't vary by culture. */
  cultures: Array<string | null>;
}

interface PageOutcome {
  saved: boolean;
  published: boolean;
  error?: string;
}

interface PageEntry {
  pageId: string;
  pageName: string;
  editPath: string;
  choices: Array<FixChoice>;
  /** Other fixable issues on this page that aren't part of this apply: their occurrence numbers need rebasing. */
  others: Array<FixChoice>;
  loadError?: string;
  document?: DocumentResponseModel;
  result?: ApplyFixesResult;
  /** What every fix on the page would do, before the user left any out: where "Put back" gets its fields from. */
  fullResult?: ApplyFixesResult;
  state: PageState;
  publish: PublishPlan;
  outcome?: PageOutcome;
}

/** What the page's variants say about whether publishing it is ours to do. */
function planPublishing(document: DocumentResponseModel): { state: PageState; publish: PublishPlan } {
  const states = document.variants.map((variant) => variant.state);
  const published = document.variants.filter((variant) => variant.state === DocumentVariantStateModel.PUBLISHED);

  // Someone has unpublished edits to this page: publishing would put those live too, so don't.
  if (states.includes(DocumentVariantStateModel.PUBLISHED_PENDING_CHANGES)) {
    return { state: "pending-changes", publish: { eligible: false, cultures: [] } };
  }

  if (published.length > 0) {
    return { state: "published", publish: { eligible: true, cultures: published.map((variant) => variant.culture ?? null) } };
  }

  return { state: "draft", publish: { eligible: false, cultures: [] } };
}

function describeError(error: unknown): string {
  if (UmbApiError.isUmbApiError(error)) {
    if (error.status === 403) {
      return "You don't have permission to do that on this page.";
    }

    const details = error.problemDetails;
    const fieldErrors = details?.errors ? Object.values(details.errors).flat().join(" ") : "";
    return fieldErrors || details?.detail || details?.title || error.message;
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

/**
 * The overlay that opens from the Scan tab's "Apply" bar: loads each affected page, shows what the fixes
 * would change (before and after), and saves - or saves and publishes - them as the signed-in user, so
 * Umbraco's own permissions and validation apply.
 */
@customElement("wordsmith-apply-fixes-modal")
export class WordsmithApplyFixesModalElement extends UmbModalBaseElement<ApplyFixesModalData, ApplyFixesModalValue> {
  @state()
  private _pages: Array<PageEntry> = [];

  @state()
  private _isLoading = true;

  @state()
  private _saving?: { done: number; total: number };

  @state()
  private _finished = false;

  // Pages the user has taken out of this apply with the x on their box. They can be put back.
  @state()
  private _excluded: ReadonlySet<string> = new Set();

  // Fixes left out one field at a time with the x on a Before/After block (all the fixes on that field go).
  @state()
  private _leftOut: ReadonlySet<string> = new Set();

  #started = false;

  protected override updated(): void {
    // The modal's data arrives after the element is created, so wait for it.
    if (!this.#started && this.data?.fixes) {
      this.#started = true;
      void this.#load(this.data.fixes, this.data.others ?? []);
    }
  }

  async #load(fixes: Array<FixChoice>, others: Array<FixChoice>) {
    const pages: Array<PageEntry> = groupByPage(fixes).map((page) => ({
      ...page,
      others: others.filter((other) => other.pageId === page.pageId),
      state: "draft",
      publish: { eligible: false, cultures: [] },
    }));

    // Always read the page as it is now, not as it was when the scan ran: fixes apply to the current text,
    // so a report that is a little out of date still works if the text is still there.
    await Promise.all(
      pages.map(async (page) => {
        const { data, error } = await tryExecute(
          this,
          DocumentService.getDocumentById({ path: { id: page.pageId } }),
          { disableNotifications: true },
        );

        if (error || !data) {
          page.loadError = error ? describeError(error) : "The page could not be loaded.";
          return;
        }

        page.document = data;
        page.fullResult = applyFixesToValues(data.values, page.choices.map(toFixRequest), page.others.map(toFixRequest));
        page.result = page.fullResult;
        Object.assign(page, planPublishing(data));
      }),
    );

    this._pages = pages;
    this._isLoading = false;
  }

  get #pagesWithChanges(): Array<PageEntry> {
    return this._pages.filter((page) => !this._excluded.has(page.pageId) && (page.result?.changes.length ?? 0) > 0);
  }

  get #canPublishSomething(): boolean {
    return this.#pagesWithChanges.some((page) => page.publish.eligible);
  }

  async #save(publish: boolean) {
    const pages = this.#pagesWithChanges;
    this._saving = { done: 0, total: pages.length };

    for (const page of pages) {
      page.outcome = await this.#savePage(page, publish);
      this._saving = { done: this._saving.done + 1, total: pages.length };
      this._pages = [...this._pages];
    }

    this._saving = undefined;

    const value: ApplyFixesModalValue = {
      appliedIds: pages.filter((page) => page.outcome?.saved).flatMap((page) => page.result?.applied ?? []),
      excludedIds: [
        ...this._pages.filter((page) => this._excluded.has(page.pageId)).flatMap((page) => page.choices.map((choice) => choice.id)),
        ...this._leftOut,
      ],
      rebased: pages.filter((page) => page.outcome?.saved).flatMap((page) => page.result?.rebased ?? []),
      savedPages: pages.filter((page) => page.outcome?.saved).length,
      publishedPages: pages.filter((page) => page.outcome?.published).length,
      failedPages: pages
        .filter((page) => page.outcome?.error)
        .map((page) => ({ pageName: page.pageName, message: page.outcome?.error ?? "" })),
    };
    this.value = value;

    // All fine: close, and let the opener tell the user. Otherwise stay open so they can read what went wrong.
    if (value.failedPages.length === 0) {
      this._submitModal();
    } else {
      this._finished = true;
    }
  }

  async #savePage(page: PageEntry, publish: boolean): Promise<PageOutcome> {
    const { document, result } = page;
    if (!document || !result) {
      return { saved: false, published: false, error: page.loadError ?? "The page could not be loaded." };
    }

    // The update replaces the whole page, so send back everything we were given, with only the edited values changed.
    const saved = await tryExecute(
      this,
      DocumentService.putDocumentById({
        path: { id: page.pageId },
        body: {
          values: result.values.map((value) => ({
            alias: value.alias,
            culture: value.culture ?? null,
            segment: value.segment ?? null,
            value: value.value,
          })),
          variants: document.variants.map((variant) => ({
            culture: variant.culture ?? null,
            segment: variant.segment ?? null,
            name: variant.name,
          })),
          template: document.template ?? null,
        },
      }),
      { disableNotifications: true },
    );

    if (saved.error) {
      return { saved: false, published: false, error: describeError(saved.error) };
    }

    if (!publish || !page.publish.eligible) {
      return { saved: true, published: false };
    }

    const published = await tryExecute(
      this,
      DocumentService.putDocumentByIdPublish({
        path: { id: page.pageId },
        body: { publishSchedules: page.publish.cultures.map((culture) => ({ culture })) },
      }),
      { disableNotifications: true },
    );

    return published.error
      ? { saved: true, published: false, error: `Saved, but publishing failed: ${describeError(published.error)}` }
      : { saved: true, published: true };
  }

  #fieldChoices(page: PageEntry, propertyPath: string): Array<FixChoice> {
    return page.choices.filter((choice) => choice.propertyPath === propertyPath);
  }

  /** Works out again what a page's remaining fixes do, now that some have been left out. */
  #recompute(page: PageEntry) {
    if (page.document) {
      // Fixes the user left out stay in the results, so they are among the ones whose numbers need rebasing.
      page.result = applyFixesToValues(
        page.document.values,
        page.choices.filter((choice) => !this._leftOut.has(choice.id)).map(toFixRequest),
        [...page.others, ...page.choices.filter((choice) => this._leftOut.has(choice.id))].map(toFixRequest),
      );
    }
  }

  #leaveOutField(page: PageEntry, propertyPath: string) {
    const next = new Set(this._leftOut);
    this.#fieldChoices(page, propertyPath).forEach((choice) => next.add(choice.id));
    this._leftOut = next;
    this.#recompute(page);
    this._pages = [...this._pages];
  }

  #putFieldBack(page: PageEntry, propertyPath: string) {
    const next = new Set(this._leftOut);
    this.#fieldChoices(page, propertyPath).forEach((choice) => next.delete(choice.id));
    this._leftOut = next;
    this.#recompute(page);
    this._pages = [...this._pages];
  }

  /** The fields of this page that were changed by a fix the user has since left out. */
  #leftOutFields(page: PageEntry): Array<FieldChange> {
    return (page.fullResult?.changes ?? []).filter((change) => {
      const choices = this.#fieldChoices(page, change.propertyPath);
      return choices.length > 0 && choices.every((choice) => this._leftOut.has(choice.id));
    });
  }

  /** A page whose every fix was left out field by field: its box has nothing left to show. */
  #isEmptied(page: PageEntry): boolean {
    return page.choices.length > 0 && page.choices.every((choice) => this._leftOut.has(choice.id));
  }

  #exclude(pageId: string) {
    this._excluded = new Set(this._excluded).add(pageId);
  }

  #restore(pageId: string) {
    const next = new Set(this._excluded);
    next.delete(pageId);
    this._excluded = next;
  }

  #renderStateTag(page: PageEntry) {
    switch (page.state) {
      case "published":
        return html`<uui-tag color="positive" look="primary">Published</uui-tag>`;
      case "pending-changes":
        return html`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
      default:
        return html`<uui-tag look="secondary">Not published</uui-tag>`;
    }
  }

  #renderPublishNote(page: PageEntry) {
    if (page.state === "pending-changes") {
      return html`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>`;
    }

    if (page.state === "draft") {
      return html`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>`;
    }

    return nothing;
  }

  #renderOutcome(page: PageEntry) {
    const { outcome } = page;
    if (!outcome) {
      return nothing;
    }

    if (outcome.error) {
      return html`<p class="note error">${outcome.error}</p>`;
    }

    return html`<p class="note ok">${outcome.published ? "Saved and published." : "Saved."}</p>`;
  }

  #renderPage(page: PageEntry) {
    const changes = page.result?.changes ?? [];
    const failed = page.result?.failed ?? [];

    return html`
      <uui-box headline=${page.pageName}>
        <div slot="header" class="page-header">
          ${page.document ? this.#renderStateTag(page) : nothing}
          <a href=${page.editPath} target="_blank" rel="noopener">Open page</a>
        </div>
        <uui-button
          slot="header-actions"
          compact
          look="default"
          label=${`Remove ${page.pageName} from this apply`}
          title="Leave this page out of this apply"
          ?disabled=${this._saving !== undefined}
          @click=${() => this.#exclude(page.pageId)}
        ><uui-icon name="icon-wrong"></uui-icon></uui-button>

        ${page.loadError ? html`<p class="note error">${page.loadError}</p>` : nothing}
        ${changes.map(
          (change) => html`<wordsmith-field-change
            class="change"
            removable
            .change=${change}
            ?disabled=${this._saving !== undefined}
            @remove=${() => this.#leaveOutField(page, change.propertyPath)}
          ></wordsmith-field-change>`,
        )}
        ${changes.length > 0 ? this.#renderPublishNote(page) : nothing}

        ${failed.length > 0
          ? html`
              <div class="cannot">
                <strong>${failed.length === 1 ? "1 fix can't" : `${failed.length} fixes can't`} be applied here</strong>
                <ul>${failed.map((failure) => html`<li>${failure.message}</li>`)}</ul>
              </div>
            `
          : nothing}
        ${this.#renderOutcome(page)}
      </uui-box>
    `;
  }

  #renderBody() {
    if (this._isLoading) {
      return html`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
    }

    const changeCount = this.#pagesWithChanges.reduce((sum, page) => sum + (page.result?.applied.length ?? 0), 0);
    const pageCount = this.#pagesWithChanges.length;

    const removed = this._pages.filter((page) => this._excluded.has(page.pageId));
    const shown = this._pages.filter((page) => !this._excluded.has(page.pageId) && !this.#isEmptied(page));
    const leftOutFields = this._pages
      .filter((page) => !this._excluded.has(page.pageId))
      .flatMap((page) => this.#leftOutFields(page).map((change) => ({ page, change })));

    return html`
      <p class="summary">
        ${changeCount === 0
          ? shown.length === 0 && removed.length + leftOutFields.length > 0
            ? "You've left everything out of this apply."
            : "None of these fixes can be applied automatically."
          : html`<strong>${changeCount}</strong> fix${changeCount === 1 ? "" : "es"} will change <strong>${pageCount}</strong>
              page${pageCount === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving
        ? html`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>`
        : nothing}
      ${shown.map((page) => this.#renderPage(page))}
      ${removed.length + leftOutFields.length > 0
        ? html`
            <div class="removed">
              <strong>Left out of this apply</strong>
              <ul>
                ${removed.map(
                  (page) => html`
                    <li>
                      ${page.pageName}
                      <uui-button compact look="outline" label=${`Put ${page.pageName} back`} ?disabled=${this._saving !== undefined} @click=${() => this.#restore(page.pageId)}>Put back</uui-button>
                    </li>
                  `,
                )}
                ${leftOutFields.map(
                  ({ page, change }) => html`
                    <li>
                      ${page.pageName}: ${describePropertyPath(change.propertyPath)}
                      <uui-button compact look="outline" label=${`Put the change to ${describePropertyPath(change.propertyPath)} back`} ?disabled=${this._saving !== undefined} @click=${() => this.#putFieldBack(page, change.propertyPath)}>Put back</uui-button>
                    </li>
                  `,
                )}
              </ul>
              <span class="muted">Their fixes stay unchanged: they're taken off your list when you save.</span>
            </div>
          `
        : nothing}
    `;
  }

  #renderActions() {
    if (this._finished) {
      return html`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
    }

    const busy = this._isLoading || this._saving !== undefined;
    const nothingToSave = this.#pagesWithChanges.length === 0;

    return html`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== undefined} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${busy || nothingToSave}
        @click=${() => this.#save(false)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${this.#canPublishSomething || nothingToSave ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${busy || nothingToSave || !this.#canPublishSomething}
        @click=${() => this.#save(true)}
      >Save and publish</uui-button>
    `;
  }

  override render() {
    return html`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${this.#renderBody()}</div>
        ${this.#renderActions()}
      </umb-body-layout>
    `;
  }

  static override styles = [
    wordsmithStyles,
    css`
      #main {
        display: grid;
        gap: var(--uui-size-layout-1);
      }

      .summary {
        margin: 0;
      }

      .status {
        margin: 0;
        display: flex;
        align-items: center;
        gap: var(--uui-size-space-3, 8px);
        color: var(--uui-color-text-alt, #53606c);
      }

      .page-header {
        display: flex;
        align-items: center;
        gap: var(--uui-size-space-4, 12px);
      }

      .change + .change {
        margin-top: var(--uui-size-space-5, 16px);
      }

      .note {
        margin: var(--uui-size-space-4, 12px) 0 0;
        font-size: 13px;
        color: var(--uui-color-text-alt, #53606c);
      }

      .note.warning {
        color: #8a4b00;
      }

      .note.error {
        color: var(--wordsmith-flagged);
        font-weight: 600;
      }

      .note.ok {
        color: #1b6a44;
        font-weight: 600;
      }

      .removed {
        padding: var(--uui-size-space-4, 12px);
        border: 1px dashed var(--uui-color-border, #d6dde5);
        border-radius: var(--uui-border-radius, 3px);
      }

      .removed ul {
        list-style: none;
        margin: var(--uui-size-space-3, 8px) 0;
        padding: 0;
        display: grid;
        gap: var(--uui-size-space-2, 6px);
      }

      .removed li {
        display: flex;
        align-items: center;
        gap: var(--uui-size-space-3, 8px);
      }

      .removed .muted {
        font-size: 13px;
        color: var(--uui-color-text-alt, #53606c);
      }

      .cannot {
        margin-top: var(--uui-size-space-5, 16px);
        padding: var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: #fff4d6;
      }

      .cannot ul {
        margin: var(--uui-size-space-2, 6px) 0 0;
        padding-left: 20px;
      }
    `,
  ];
}

export default WordsmithApplyFixesModalElement;
