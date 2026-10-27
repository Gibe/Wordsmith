import { html as r, nothing as h, css as V, state as g, customElement as Y } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as j } from "@umbraco-cms/backoffice/modal";
import { DocumentService as b, DocumentVariantStateModel as S } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute as _, UmbApiError as q } from "@umbraco-cms/backoffice/resources";
import { g as J, a as O } from "./fix-basket-BVviR5hL.js";
import { a as I, d as k } from "./fix-locator-Bpm8Us4-.js";
import "./field-change.element-DXy28TWX.js";
import { w as K } from "./wordsmith-styles-DOm0LlAo.js";
var Q = Object.defineProperty, X = Object.getOwnPropertyDescriptor, N = (e) => {
  throw TypeError(e);
}, p = (e, t, i, s) => {
  for (var u = s > 1 ? void 0 : s ? X(t, i) : t, l = e.length - 1, o; l >= 0; l--)
    (o = e[l]) && (u = (s ? o(t, i, u) : o(u)) || u);
  return s && u && Q(t, i, u), u;
}, w = (e, t, i) => t.has(e) || N("Cannot " + i), c = (e, t, i) => (w(e, t, "read from private field"), i ? i.call(e) : t.get(e)), E = (e, t, i) => t.has(e) ? N("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, i), Z = (e, t, i, s) => (w(e, t, "write to private field"), t.set(e, i), i), n = (e, t, i) => (w(e, t, "access private method"), i), m, a, z, f, y, x, M, v, P, D, C, L, A, B, F, T, W, U, R, G, H;
function ee(e) {
  const t = e.variants.map((s) => s.state), i = e.variants.filter((s) => s.state === S.PUBLISHED);
  return t.includes(S.PUBLISHED_PENDING_CHANGES) ? { state: "pending-changes", publish: { eligible: !1, cultures: [] } } : i.length > 0 ? { state: "published", publish: { eligible: !0, cultures: i.map((s) => s.culture ?? null) } } : { state: "draft", publish: { eligible: !1, cultures: [] } };
}
function $(e) {
  if (q.isUmbApiError(e)) {
    if (e.status === 403)
      return "You don't have permission to do that on this page.";
    const t = e.problemDetails;
    return (t?.errors ? Object.values(t.errors).flat().join(" ") : "") || t?.detail || t?.title || e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}
let d = class extends j {
  constructor() {
    super(...arguments), E(this, a), this._pages = [], this._isLoading = !0, this._finished = !1, this._excluded = /* @__PURE__ */ new Set(), this._leftOut = /* @__PURE__ */ new Set(), E(this, m, !1);
  }
  updated() {
    !c(this, m) && this.data?.fixes && (Z(this, m, !0), n(this, a, z).call(this, this.data.fixes));
  }
  render() {
    return r`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${n(this, a, G).call(this)}</div>
        ${n(this, a, H).call(this)}
      </umb-body-layout>
    `;
  }
};
m = /* @__PURE__ */ new WeakMap();
a = /* @__PURE__ */ new WeakSet();
z = async function(e) {
  const t = J(e).map((i) => ({
    ...i,
    state: "draft",
    publish: { eligible: !1, cultures: [] }
  }));
  await Promise.all(
    t.map(async (i) => {
      const { data: s, error: u } = await _(
        this,
        b.getDocumentById({ path: { id: i.pageId } }),
        { disableNotifications: !0 }
      );
      if (u || !s) {
        i.loadError = u ? $(u) : "The page could not be loaded.";
        return;
      }
      i.document = s, i.fullResult = I(s.values, i.choices.map(O)), i.result = i.fullResult, Object.assign(i, ee(s));
    })
  ), this._pages = t, this._isLoading = !1;
};
f = function() {
  return this._pages.filter((e) => !this._excluded.has(e.pageId) && (e.result?.changes.length ?? 0) > 0);
};
y = function() {
  return c(this, a, f).some((e) => e.publish.eligible);
};
x = async function(e) {
  const t = c(this, a, f);
  this._saving = { done: 0, total: t.length };
  for (const s of t)
    s.outcome = await n(this, a, M).call(this, s, e), this._saving = { done: this._saving.done + 1, total: t.length }, this._pages = [...this._pages];
  this._saving = void 0;
  const i = {
    appliedIds: t.filter((s) => s.outcome?.saved).flatMap((s) => s.result?.applied ?? []),
    excludedIds: [
      ...this._pages.filter((s) => this._excluded.has(s.pageId)).flatMap((s) => s.choices.map((u) => u.id)),
      ...this._leftOut
    ],
    savedPages: t.filter((s) => s.outcome?.saved).length,
    publishedPages: t.filter((s) => s.outcome?.published).length,
    failedPages: t.filter((s) => s.outcome?.error).map((s) => ({ pageName: s.pageName, message: s.outcome?.error ?? "" }))
  };
  this.value = i, i.failedPages.length === 0 ? this._submitModal() : this._finished = !0;
};
M = async function(e, t) {
  const { document: i, result: s } = e;
  if (!i || !s)
    return { saved: !1, published: !1, error: e.loadError ?? "The page could not be loaded." };
  const u = await _(
    this,
    b.putDocumentById({
      path: { id: e.pageId },
      body: {
        values: s.values.map((o) => ({
          alias: o.alias,
          culture: o.culture ?? null,
          segment: o.segment ?? null,
          value: o.value
        })),
        variants: i.variants.map((o) => ({
          culture: o.culture ?? null,
          segment: o.segment ?? null,
          name: o.name
        })),
        template: i.template ?? null
      }
    }),
    { disableNotifications: !0 }
  );
  if (u.error)
    return { saved: !1, published: !1, error: $(u.error) };
  if (!t || !e.publish.eligible)
    return { saved: !0, published: !1 };
  const l = await _(
    this,
    b.putDocumentByIdPublish({
      path: { id: e.pageId },
      body: { publishSchedules: e.publish.cultures.map((o) => ({ culture: o })) }
    }),
    { disableNotifications: !0 }
  );
  return l.error ? { saved: !0, published: !1, error: `Saved, but publishing failed: ${$(l.error)}` } : { saved: !0, published: !0 };
};
v = function(e, t) {
  return e.choices.filter((i) => i.propertyPath === t);
};
P = function(e) {
  e.document && (e.result = I(
    e.document.values,
    e.choices.filter((t) => !this._leftOut.has(t.id)).map(O)
  ));
};
D = function(e, t) {
  const i = new Set(this._leftOut);
  n(this, a, v).call(this, e, t).forEach((s) => i.add(s.id)), this._leftOut = i, n(this, a, P).call(this, e), this._pages = [...this._pages];
};
C = function(e, t) {
  const i = new Set(this._leftOut);
  n(this, a, v).call(this, e, t).forEach((s) => i.delete(s.id)), this._leftOut = i, n(this, a, P).call(this, e), this._pages = [...this._pages];
};
L = function(e) {
  return (e.fullResult?.changes ?? []).filter((t) => {
    const i = n(this, a, v).call(this, e, t.propertyPath);
    return i.length > 0 && i.every((s) => this._leftOut.has(s.id));
  });
};
A = function(e) {
  return e.choices.length > 0 && e.choices.every((t) => this._leftOut.has(t.id));
};
B = function(e) {
  this._excluded = new Set(this._excluded).add(e);
};
F = function(e) {
  const t = new Set(this._excluded);
  t.delete(e), this._excluded = t;
};
T = function(e) {
  switch (e.state) {
    case "published":
      return r`<uui-tag color="positive" look="primary">Published</uui-tag>`;
    case "pending-changes":
      return r`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
    default:
      return r`<uui-tag look="secondary">Not published</uui-tag>`;
  }
};
W = function(e) {
  return e.state === "pending-changes" ? r`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>` : e.state === "draft" ? r`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>` : h;
};
U = function(e) {
  const { outcome: t } = e;
  return t ? t.error ? r`<p class="note error">${t.error}</p>` : r`<p class="note ok">${t.published ? "Saved and published." : "Saved."}</p>` : h;
};
R = function(e) {
  const t = e.result?.changes ?? [], i = e.result?.failed ?? [];
  return r`
      <uui-box headline=${e.pageName}>
        <div slot="header" class="page-header">
          ${e.document ? n(this, a, T).call(this, e) : h}
          <a href=${e.editPath} target="_blank" rel="noopener">Open page</a>
        </div>
        <uui-button
          slot="header-actions"
          compact
          look="default"
          label=${`Remove ${e.pageName} from this apply`}
          title="Leave this page out of this apply"
          ?disabled=${this._saving !== void 0}
          @click=${() => n(this, a, B).call(this, e.pageId)}
        ><uui-icon name="icon-wrong"></uui-icon></uui-button>

        ${e.loadError ? r`<p class="note error">${e.loadError}</p>` : h}
        ${t.map(
    (s) => r`<wordsmith-field-change
            class="change"
            removable
            .change=${s}
            ?disabled=${this._saving !== void 0}
            @remove=${() => n(this, a, D).call(this, e, s.propertyPath)}
          ></wordsmith-field-change>`
  )}
        ${t.length > 0 ? n(this, a, W).call(this, e) : h}

        ${i.length > 0 ? r`
              <div class="cannot">
                <strong>${i.length === 1 ? "1 fix can't" : `${i.length} fixes can't`} be applied here</strong>
                <ul>${i.map((s) => r`<li>${s.message}</li>`)}</ul>
              </div>
            ` : h}
        ${n(this, a, U).call(this, e)}
      </uui-box>
    `;
};
G = function() {
  if (this._isLoading)
    return r`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
  const e = c(this, a, f).reduce((l, o) => l + (o.result?.applied.length ?? 0), 0), t = c(this, a, f).length, i = this._pages.filter((l) => this._excluded.has(l.pageId)), s = this._pages.filter((l) => !this._excluded.has(l.pageId) && !n(this, a, A).call(this, l)), u = this._pages.filter((l) => !this._excluded.has(l.pageId)).flatMap((l) => n(this, a, L).call(this, l).map((o) => ({ page: l, change: o })));
  return r`
      <p class="summary">
        ${e === 0 ? s.length === 0 && i.length + u.length > 0 ? "You've left everything out of this apply." : "None of these fixes can be applied automatically." : r`<strong>${e}</strong> fix${e === 1 ? "" : "es"} will change <strong>${t}</strong>
              page${t === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving ? r`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>` : h}
      ${s.map((l) => n(this, a, R).call(this, l))}
      ${i.length + u.length > 0 ? r`
            <div class="removed">
              <strong>Left out of this apply</strong>
              <ul>
                ${i.map(
    (l) => r`
                    <li>
                      ${l.pageName}
                      <uui-button compact look="outline" label=${`Put ${l.pageName} back`} ?disabled=${this._saving !== void 0} @click=${() => n(this, a, F).call(this, l.pageId)}>Put back</uui-button>
                    </li>
                  `
  )}
                ${u.map(
    ({ page: l, change: o }) => r`
                    <li>
                      ${l.pageName}: ${k(o.propertyPath)}
                      <uui-button compact look="outline" label=${`Put the change to ${k(o.propertyPath)} back`} ?disabled=${this._saving !== void 0} @click=${() => n(this, a, C).call(this, l, o.propertyPath)}>Put back</uui-button>
                    </li>
                  `
  )}
              </ul>
              <span class="muted">Their fixes stay unchanged: they're taken off your list when you save.</span>
            </div>
          ` : h}
    `;
};
H = function() {
  if (this._finished)
    return r`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
  const e = this._isLoading || this._saving !== void 0, t = c(this, a, f).length === 0;
  return r`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== void 0} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${e || t}
        @click=${() => n(this, a, x).call(this, !1)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${c(this, a, y) || t ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${e || t || !c(this, a, y)}
        @click=${() => n(this, a, x).call(this, !0)}
      >Save and publish</uui-button>
    `;
};
d.styles = [
  K,
  V`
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
p([
  g()
], d.prototype, "_pages", 2);
p([
  g()
], d.prototype, "_isLoading", 2);
p([
  g()
], d.prototype, "_saving", 2);
p([
  g()
], d.prototype, "_finished", 2);
p([
  g()
], d.prototype, "_excluded", 2);
p([
  g()
], d.prototype, "_leftOut", 2);
d = p([
  Y("wordsmith-apply-fixes-modal")
], d);
const ue = d;
export {
  d as WordsmithApplyFixesModalElement,
  ue as default
};
//# sourceMappingURL=apply-fixes-modal.element-CKBpFAYQ.js.map
