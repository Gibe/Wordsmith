import { html as a, nothing as c, css as A, state as m, customElement as B } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as L } from "@umbraco-cms/backoffice/modal";
import { DocumentService as v, DocumentVariantStateModel as w } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute as b, UmbApiError as O } from "@umbraco-cms/backoffice/resources";
import { g as T, a as W } from "./fix-basket-BVviR5hL.js";
import { a as U } from "./fix-locator-Bpm8Us4-.js";
import "./field-change.element-CPL2r07G.js";
import { w as F } from "./wordsmith-styles-DOm0LlAo.js";
var G = Object.defineProperty, H = Object.getOwnPropertyDescriptor, E = (e) => {
  throw TypeError(e);
}, g = (e, t, s, i) => {
  for (var n = i > 1 ? void 0 : i ? H(t, s) : t, h = e.length - 1, o; h >= 0; h--)
    (o = e[h]) && (n = (i ? o(t, s, n) : o(n)) || n);
  return i && n && G(t, s, n), n;
}, x = (e, t, s) => t.has(e) || E("Cannot " + s), u = (e, t, s) => (x(e, t, "read from private field"), s ? s.call(e) : t.get(e)), S = (e, t, s) => t.has(e) ? E("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), V = (e, t, s, i) => (x(e, t, "write to private field"), t.set(e, s), s), l = (e, t, s) => (x(e, t, "access private method"), s), f, r, P, p, _, y, k, D, N, M, C, I, z;
function j(e) {
  const t = e.variants.map((i) => i.state), s = e.variants.filter((i) => i.state === w.PUBLISHED);
  return t.includes(w.PUBLISHED_PENDING_CHANGES) ? { state: "pending-changes", publish: { eligible: !1, cultures: [] } } : s.length > 0 ? { state: "published", publish: { eligible: !0, cultures: s.map((i) => i.culture ?? null) } } : { state: "draft", publish: { eligible: !1, cultures: [] } };
}
function $(e) {
  if (O.isUmbApiError(e)) {
    if (e.status === 403)
      return "You don't have permission to do that on this page.";
    const t = e.problemDetails;
    return (t?.errors ? Object.values(t.errors).flat().join(" ") : "") || t?.detail || t?.title || e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}
let d = class extends L {
  constructor() {
    super(...arguments), S(this, r), this._pages = [], this._isLoading = !0, this._finished = !1, S(this, f, !1);
  }
  updated() {
    !u(this, f) && this.data?.fixes && (V(this, f, !0), l(this, r, P).call(this, this.data.fixes));
  }
  render() {
    return a`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${l(this, r, I).call(this)}</div>
        ${l(this, r, z).call(this)}
      </umb-body-layout>
    `;
  }
};
f = /* @__PURE__ */ new WeakMap();
r = /* @__PURE__ */ new WeakSet();
P = async function(e) {
  const t = T(e).map((s) => ({
    ...s,
    state: "draft",
    publish: { eligible: !1, cultures: [] }
  }));
  await Promise.all(
    t.map(async (s) => {
      const { data: i, error: n } = await b(
        this,
        v.getDocumentById({ path: { id: s.pageId } }),
        { disableNotifications: !0 }
      );
      if (n || !i) {
        s.loadError = n ? $(n) : "The page could not be loaded.";
        return;
      }
      s.document = i, s.result = U(i.values, s.choices.map(W)), Object.assign(s, j(i));
    })
  ), this._pages = t, this._isLoading = !1;
};
p = function() {
  return this._pages.filter((e) => (e.result?.changes.length ?? 0) > 0);
};
_ = function() {
  return u(this, r, p).some((e) => e.publish.eligible);
};
y = async function(e) {
  const t = u(this, r, p);
  this._saving = { done: 0, total: t.length };
  for (const i of t)
    i.outcome = await l(this, r, k).call(this, i, e), this._saving = { done: this._saving.done + 1, total: t.length }, this._pages = [...this._pages];
  this._saving = void 0;
  const s = {
    appliedIds: t.filter((i) => i.outcome?.saved).flatMap((i) => i.result?.applied ?? []),
    savedPages: t.filter((i) => i.outcome?.saved).length,
    publishedPages: t.filter((i) => i.outcome?.published).length,
    failedPages: t.filter((i) => i.outcome?.error).map((i) => ({ pageName: i.pageName, message: i.outcome?.error ?? "" }))
  };
  this.value = s, s.failedPages.length === 0 ? this._submitModal() : this._finished = !0;
};
k = async function(e, t) {
  const { document: s, result: i } = e;
  if (!s || !i)
    return { saved: !1, published: !1, error: e.loadError ?? "The page could not be loaded." };
  const n = await b(
    this,
    v.putDocumentById({
      path: { id: e.pageId },
      body: {
        values: i.values.map((o) => ({
          alias: o.alias,
          culture: o.culture ?? null,
          segment: o.segment ?? null,
          value: o.value
        })),
        variants: s.variants.map((o) => ({
          culture: o.culture ?? null,
          segment: o.segment ?? null,
          name: o.name
        })),
        template: s.template ?? null
      }
    }),
    { disableNotifications: !0 }
  );
  if (n.error)
    return { saved: !1, published: !1, error: $(n.error) };
  if (!t || !e.publish.eligible)
    return { saved: !0, published: !1 };
  const h = await b(
    this,
    v.putDocumentByIdPublish({
      path: { id: e.pageId },
      body: { publishSchedules: e.publish.cultures.map((o) => ({ culture: o })) }
    }),
    { disableNotifications: !0 }
  );
  return h.error ? { saved: !0, published: !1, error: `Saved, but publishing failed: ${$(h.error)}` } : { saved: !0, published: !0 };
};
D = function(e) {
  switch (e.state) {
    case "published":
      return a`<uui-tag color="positive" look="primary">Published</uui-tag>`;
    case "pending-changes":
      return a`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
    default:
      return a`<uui-tag look="secondary">Not published</uui-tag>`;
  }
};
N = function(e) {
  return e.state === "pending-changes" ? a`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>` : e.state === "draft" ? a`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>` : c;
};
M = function(e) {
  const { outcome: t } = e;
  return t ? t.error ? a`<p class="note error">${t.error}</p>` : a`<p class="note ok">${t.published ? "Saved and published." : "Saved."}</p>` : c;
};
C = function(e) {
  const t = e.result?.changes ?? [], s = e.result?.failed ?? [];
  return a`
      <uui-box headline=${e.pageName}>
        <div slot="header" class="page-header">
          ${e.document ? l(this, r, D).call(this, e) : c}
          <a href=${e.editPath} target="_blank" rel="noopener">Open page</a>
        </div>

        ${e.loadError ? a`<p class="note error">${e.loadError}</p>` : c}
        ${t.map((i) => a`<wordsmith-field-change class="change" .change=${i}></wordsmith-field-change>`)}
        ${t.length > 0 ? l(this, r, N).call(this, e) : c}

        ${s.length > 0 ? a`
              <div class="cannot">
                <strong>${s.length === 1 ? "1 fix can't" : `${s.length} fixes can't`} be applied here</strong>
                <ul>${s.map((i) => a`<li>${i.message}</li>`)}</ul>
              </div>
            ` : c}
        ${l(this, r, M).call(this, e)}
      </uui-box>
    `;
};
I = function() {
  if (this._isLoading)
    return a`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
  const e = u(this, r, p).reduce((s, i) => s + (i.result?.applied.length ?? 0), 0), t = u(this, r, p).length;
  return a`
      <p class="summary">
        ${e === 0 ? "None of these fixes can be applied automatically." : a`<strong>${e}</strong> fix${e === 1 ? "" : "es"} will change <strong>${t}</strong>
              page${t === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving ? a`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>` : c}
      ${this._pages.map((s) => l(this, r, C).call(this, s))}
    `;
};
z = function() {
  if (this._finished)
    return a`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
  const e = this._isLoading || this._saving !== void 0, t = u(this, r, p).length === 0;
  return a`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== void 0} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${e || t}
        @click=${() => l(this, r, y).call(this, !1)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${u(this, r, _) || t ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${e || t || !u(this, r, _)}
        @click=${() => l(this, r, y).call(this, !0)}
      >Save and publish</uui-button>
    `;
};
d.styles = [
  F,
  A`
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
  m()
], d.prototype, "_pages", 2);
g([
  m()
], d.prototype, "_isLoading", 2);
g([
  m()
], d.prototype, "_saving", 2);
g([
  m()
], d.prototype, "_finished", 2);
d = g([
  B("wordsmith-apply-fixes-modal")
], d);
const ee = d;
export {
  d as WordsmithApplyFixesModalElement,
  ee as default
};
//# sourceMappingURL=apply-fixes-modal.element-DujkFNU9.js.map
