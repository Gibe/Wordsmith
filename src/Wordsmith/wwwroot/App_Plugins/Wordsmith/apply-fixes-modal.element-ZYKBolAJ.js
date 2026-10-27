import { html as a, nothing as d, css as T, state as f, customElement as B } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as O } from "@umbraco-cms/backoffice/modal";
import { DocumentService as v, DocumentVariantStateModel as w } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute as b, UmbApiError as W } from "@umbraco-cms/backoffice/resources";
import { g as U, a as F } from "./fix-basket-BVviR5hL.js";
import { a as G } from "./fix-locator-Bpm8Us4-.js";
import "./field-change.element-CPL2r07G.js";
import { w as H } from "./wordsmith-styles-DOm0LlAo.js";
var R = Object.defineProperty, V = Object.getOwnPropertyDescriptor, P = (e) => {
  throw TypeError(e);
}, g = (e, t, i, s) => {
  for (var r = s > 1 ? void 0 : s ? V(t, i) : t, h = e.length - 1, l; h >= 0; h--)
    (l = e[h]) && (r = (s ? l(t, i, r) : l(r)) || r);
  return s && r && R(t, i, r), r;
}, $ = (e, t, i) => t.has(e) || P("Cannot " + i), c = (e, t, i) => ($(e, t, "read from private field"), i ? i.call(e) : t.get(e)), S = (e, t, i) => t.has(e) ? P("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, i), Y = (e, t, i, s) => ($(e, t, "write to private field"), t.set(e, i), i), n = (e, t, i) => ($(e, t, "access private method"), i), m, o, E, p, _, y, k, I, N, z, D, M, C, L, A;
function j(e) {
  const t = e.variants.map((s) => s.state), i = e.variants.filter((s) => s.state === w.PUBLISHED);
  return t.includes(w.PUBLISHED_PENDING_CHANGES) ? { state: "pending-changes", publish: { eligible: !1, cultures: [] } } : i.length > 0 ? { state: "published", publish: { eligible: !0, cultures: i.map((s) => s.culture ?? null) } } : { state: "draft", publish: { eligible: !1, cultures: [] } };
}
function x(e) {
  if (W.isUmbApiError(e)) {
    if (e.status === 403)
      return "You don't have permission to do that on this page.";
    const t = e.problemDetails;
    return (t?.errors ? Object.values(t.errors).flat().join(" ") : "") || t?.detail || t?.title || e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}
let u = class extends O {
  constructor() {
    super(...arguments), S(this, o), this._pages = [], this._isLoading = !0, this._finished = !1, this._excluded = /* @__PURE__ */ new Set(), S(this, m, !1);
  }
  updated() {
    !c(this, m) && this.data?.fixes && (Y(this, m, !0), n(this, o, E).call(this, this.data.fixes));
  }
  render() {
    return a`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${n(this, o, L).call(this)}</div>
        ${n(this, o, A).call(this)}
      </umb-body-layout>
    `;
  }
};
m = /* @__PURE__ */ new WeakMap();
o = /* @__PURE__ */ new WeakSet();
E = async function(e) {
  const t = U(e).map((i) => ({
    ...i,
    state: "draft",
    publish: { eligible: !1, cultures: [] }
  }));
  await Promise.all(
    t.map(async (i) => {
      const { data: s, error: r } = await b(
        this,
        v.getDocumentById({ path: { id: i.pageId } }),
        { disableNotifications: !0 }
      );
      if (r || !s) {
        i.loadError = r ? x(r) : "The page could not be loaded.";
        return;
      }
      i.document = s, i.result = G(s.values, i.choices.map(F)), Object.assign(i, j(s));
    })
  ), this._pages = t, this._isLoading = !1;
};
p = function() {
  return this._pages.filter((e) => !this._excluded.has(e.pageId) && (e.result?.changes.length ?? 0) > 0);
};
_ = function() {
  return c(this, o, p).some((e) => e.publish.eligible);
};
y = async function(e) {
  const t = c(this, o, p);
  this._saving = { done: 0, total: t.length };
  for (const s of t)
    s.outcome = await n(this, o, k).call(this, s, e), this._saving = { done: this._saving.done + 1, total: t.length }, this._pages = [...this._pages];
  this._saving = void 0;
  const i = {
    appliedIds: t.filter((s) => s.outcome?.saved).flatMap((s) => s.result?.applied ?? []),
    excludedIds: this._pages.filter((s) => this._excluded.has(s.pageId)).flatMap((s) => s.choices.map((r) => r.id)),
    savedPages: t.filter((s) => s.outcome?.saved).length,
    publishedPages: t.filter((s) => s.outcome?.published).length,
    failedPages: t.filter((s) => s.outcome?.error).map((s) => ({ pageName: s.pageName, message: s.outcome?.error ?? "" }))
  };
  this.value = i, i.failedPages.length === 0 ? this._submitModal() : this._finished = !0;
};
k = async function(e, t) {
  const { document: i, result: s } = e;
  if (!i || !s)
    return { saved: !1, published: !1, error: e.loadError ?? "The page could not be loaded." };
  const r = await b(
    this,
    v.putDocumentById({
      path: { id: e.pageId },
      body: {
        values: s.values.map((l) => ({
          alias: l.alias,
          culture: l.culture ?? null,
          segment: l.segment ?? null,
          value: l.value
        })),
        variants: i.variants.map((l) => ({
          culture: l.culture ?? null,
          segment: l.segment ?? null,
          name: l.name
        })),
        template: i.template ?? null
      }
    }),
    { disableNotifications: !0 }
  );
  if (r.error)
    return { saved: !1, published: !1, error: x(r.error) };
  if (!t || !e.publish.eligible)
    return { saved: !0, published: !1 };
  const h = await b(
    this,
    v.putDocumentByIdPublish({
      path: { id: e.pageId },
      body: { publishSchedules: e.publish.cultures.map((l) => ({ culture: l })) }
    }),
    { disableNotifications: !0 }
  );
  return h.error ? { saved: !0, published: !1, error: `Saved, but publishing failed: ${x(h.error)}` } : { saved: !0, published: !0 };
};
I = function(e) {
  this._excluded = new Set(this._excluded).add(e);
};
N = function(e) {
  const t = new Set(this._excluded);
  t.delete(e), this._excluded = t;
};
z = function(e) {
  switch (e.state) {
    case "published":
      return a`<uui-tag color="positive" look="primary">Published</uui-tag>`;
    case "pending-changes":
      return a`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
    default:
      return a`<uui-tag look="secondary">Not published</uui-tag>`;
  }
};
D = function(e) {
  return e.state === "pending-changes" ? a`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>` : e.state === "draft" ? a`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>` : d;
};
M = function(e) {
  const { outcome: t } = e;
  return t ? t.error ? a`<p class="note error">${t.error}</p>` : a`<p class="note ok">${t.published ? "Saved and published." : "Saved."}</p>` : d;
};
C = function(e) {
  const t = e.result?.changes ?? [], i = e.result?.failed ?? [];
  return a`
      <uui-box headline=${e.pageName}>
        <div slot="header" class="page-header">
          ${e.document ? n(this, o, z).call(this, e) : d}
          <a href=${e.editPath} target="_blank" rel="noopener">Open page</a>
        </div>
        <uui-button
          slot="header-actions"
          compact
          look="default"
          label=${`Remove ${e.pageName} from this apply`}
          title="Leave this page out of this apply"
          ?disabled=${this._saving !== void 0}
          @click=${() => n(this, o, I).call(this, e.pageId)}
        ><uui-icon name="icon-wrong"></uui-icon></uui-button>

        ${e.loadError ? a`<p class="note error">${e.loadError}</p>` : d}
        ${t.map((s) => a`<wordsmith-field-change class="change" .change=${s}></wordsmith-field-change>`)}
        ${t.length > 0 ? n(this, o, D).call(this, e) : d}

        ${i.length > 0 ? a`
              <div class="cannot">
                <strong>${i.length === 1 ? "1 fix can't" : `${i.length} fixes can't`} be applied here</strong>
                <ul>${i.map((s) => a`<li>${s.message}</li>`)}</ul>
              </div>
            ` : d}
        ${n(this, o, M).call(this, e)}
      </uui-box>
    `;
};
L = function() {
  if (this._isLoading)
    return a`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
  const e = c(this, o, p).reduce((s, r) => s + (r.result?.applied.length ?? 0), 0), t = c(this, o, p).length, i = this._pages.filter((s) => this._excluded.has(s.pageId));
  return a`
      <p class="summary">
        ${e === 0 ? i.length > 0 && i.length === this._pages.length ? "You've left every page out of this apply." : "None of these fixes can be applied automatically." : a`<strong>${e}</strong> fix${e === 1 ? "" : "es"} will change <strong>${t}</strong>
              page${t === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving ? a`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>` : d}
      ${this._pages.filter((s) => !this._excluded.has(s.pageId)).map((s) => n(this, o, C).call(this, s))}
      ${i.length > 0 ? a`
            <div class="removed">
              <strong>Left out of this apply</strong>
              <ul>
                ${i.map(
    (s) => a`
                    <li>
                      ${s.pageName}
                      <uui-button compact look="outline" label=${`Put ${s.pageName} back`} ?disabled=${this._saving !== void 0} @click=${() => n(this, o, N).call(this, s.pageId)}>Put back</uui-button>
                    </li>
                  `
  )}
              </ul>
              <span class="muted">Their fixes stay unchanged: they're taken off your list when you save.</span>
            </div>
          ` : d}
    `;
};
A = function() {
  if (this._finished)
    return a`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
  const e = this._isLoading || this._saving !== void 0, t = c(this, o, p).length === 0;
  return a`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== void 0} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${e || t}
        @click=${() => n(this, o, y).call(this, !1)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${c(this, o, _) || t ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${e || t || !c(this, o, _)}
        @click=${() => n(this, o, y).call(this, !0)}
      >Save and publish</uui-button>
    `;
};
u.styles = [
  H,
  T`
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
    `
];
g([
  f()
], u.prototype, "_pages", 2);
g([
  f()
], u.prototype, "_isLoading", 2);
g([
  f()
], u.prototype, "_saving", 2);
g([
  f()
], u.prototype, "_finished", 2);
g([
  f()
], u.prototype, "_excluded", 2);
u = g([
  B("wordsmith-apply-fixes-modal")
], u);
const se = u;
export {
  u as WordsmithApplyFixesModalElement,
  se as default
};
//# sourceMappingURL=apply-fixes-modal.element-ZYKBolAJ.js.map
