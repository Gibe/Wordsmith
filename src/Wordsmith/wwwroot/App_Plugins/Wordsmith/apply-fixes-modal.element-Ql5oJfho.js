import { html as n, nothing as h, css as V, state as g, customElement as Y } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as j } from "@umbraco-cms/backoffice/modal";
import { DocumentService as _, DocumentVariantStateModel as k } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute as y, UmbApiError as q } from "@umbraco-cms/backoffice/resources";
import { g as J, b as v } from "./fix-basket-DBfkszst.js";
import { a as I, d as E } from "./fix-locator-CAFBjCCP.js";
import "./field-change.element-C0IUEYSu.js";
import { w as K } from "./wordsmith-styles-DOm0LlAo.js";
var Q = Object.defineProperty, X = Object.getOwnPropertyDescriptor, N = (e) => {
  throw TypeError(e);
}, p = (e, t, s, i) => {
  for (var o = i > 1 ? void 0 : i ? X(t, s) : t, a = e.length - 1, r; a >= 0; a--)
    (r = e[a]) && (o = (i ? r(t, s, o) : r(o)) || o);
  return i && o && Q(t, s, o), o;
}, P = (e, t, s) => t.has(e) || N("Cannot " + s), c = (e, t, s) => (P(e, t, "read from private field"), s ? s.call(e) : t.get(e)), O = (e, t, s) => t.has(e) ? N("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), Z = (e, t, s, i) => (P(e, t, "write to private field"), t.set(e, s), s), u = (e, t, s) => (P(e, t, "access private method"), s), m, l, M, f, x, $, z, b, S, D, C, L, A, B, F, T, W, U, R, G, H;
function ee(e) {
  const t = e.variants.map((i) => i.state), s = e.variants.filter((i) => i.state === k.PUBLISHED);
  return t.includes(k.PUBLISHED_PENDING_CHANGES) ? { state: "pending-changes", publish: { eligible: !1, cultures: [] } } : s.length > 0 ? { state: "published", publish: { eligible: !0, cultures: s.map((i) => i.culture ?? null) } } : { state: "draft", publish: { eligible: !1, cultures: [] } };
}
function w(e) {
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
    super(...arguments), O(this, l), this._pages = [], this._isLoading = !0, this._finished = !1, this._excluded = /* @__PURE__ */ new Set(), this._leftOut = /* @__PURE__ */ new Set(), O(this, m, !1);
  }
  updated() {
    !c(this, m) && this.data?.fixes && (Z(this, m, !0), u(this, l, M).call(this, this.data.fixes, this.data.others ?? []));
  }
  render() {
    return n`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${u(this, l, G).call(this)}</div>
        ${u(this, l, H).call(this)}
      </umb-body-layout>
    `;
  }
};
m = /* @__PURE__ */ new WeakMap();
l = /* @__PURE__ */ new WeakSet();
M = async function(e, t) {
  const s = J(e).map((i) => ({
    ...i,
    others: t.filter((o) => o.pageId === i.pageId),
    state: "draft",
    publish: { eligible: !1, cultures: [] }
  }));
  await Promise.all(
    s.map(async (i) => {
      const { data: o, error: a } = await y(
        this,
        _.getDocumentById({ path: { id: i.pageId } }),
        { disableNotifications: !0 }
      );
      if (a || !o) {
        i.loadError = a ? w(a) : "The page could not be loaded.";
        return;
      }
      i.document = o, i.fullResult = I(o.values, i.choices.map(v), i.others.map(v)), i.result = i.fullResult, Object.assign(i, ee(o));
    })
  ), this._pages = s, this._isLoading = !1;
};
f = function() {
  return this._pages.filter((e) => !this._excluded.has(e.pageId) && (e.result?.changes.length ?? 0) > 0);
};
x = function() {
  return c(this, l, f).some((e) => e.publish.eligible);
};
$ = async function(e) {
  const t = c(this, l, f);
  this._saving = { done: 0, total: t.length };
  for (const i of t)
    i.outcome = await u(this, l, z).call(this, i, e), this._saving = { done: this._saving.done + 1, total: t.length }, this._pages = [...this._pages];
  this._saving = void 0;
  const s = {
    appliedIds: t.filter((i) => i.outcome?.saved).flatMap((i) => i.result?.applied ?? []),
    excludedIds: [
      ...this._pages.filter((i) => this._excluded.has(i.pageId)).flatMap((i) => i.choices.map((o) => o.id)),
      ...this._leftOut
    ],
    rebased: t.filter((i) => i.outcome?.saved).flatMap((i) => i.result?.rebased ?? []),
    savedPages: t.filter((i) => i.outcome?.saved).length,
    publishedPages: t.filter((i) => i.outcome?.published).length,
    failedPages: t.filter((i) => i.outcome?.error).map((i) => ({ pageName: i.pageName, message: i.outcome?.error ?? "" }))
  };
  this.value = s, s.failedPages.length === 0 ? this._submitModal() : this._finished = !0;
};
z = async function(e, t) {
  const { document: s, result: i } = e;
  if (!s || !i)
    return { saved: !1, published: !1, error: e.loadError ?? "The page could not be loaded." };
  const o = await y(
    this,
    _.putDocumentById({
      path: { id: e.pageId },
      body: {
        values: i.values.map((r) => ({
          alias: r.alias,
          culture: r.culture ?? null,
          segment: r.segment ?? null,
          value: r.value
        })),
        variants: s.variants.map((r) => ({
          culture: r.culture ?? null,
          segment: r.segment ?? null,
          name: r.name
        })),
        template: s.template ?? null
      }
    }),
    { disableNotifications: !0 }
  );
  if (o.error)
    return { saved: !1, published: !1, error: w(o.error) };
  if (!t || !e.publish.eligible)
    return { saved: !0, published: !1 };
  const a = await y(
    this,
    _.putDocumentByIdPublish({
      path: { id: e.pageId },
      body: { publishSchedules: e.publish.cultures.map((r) => ({ culture: r })) }
    }),
    { disableNotifications: !0 }
  );
  return a.error ? { saved: !0, published: !1, error: `Saved, but publishing failed: ${w(a.error)}` } : { saved: !0, published: !0 };
};
b = function(e, t) {
  return e.choices.filter((s) => s.propertyPath === t);
};
S = function(e) {
  e.document && (e.result = I(
    e.document.values,
    e.choices.filter((t) => !this._leftOut.has(t.id)).map(v),
    [...e.others, ...e.choices.filter((t) => this._leftOut.has(t.id))].map(v)
  ));
};
D = function(e, t) {
  const s = new Set(this._leftOut);
  u(this, l, b).call(this, e, t).forEach((i) => s.add(i.id)), this._leftOut = s, u(this, l, S).call(this, e), this._pages = [...this._pages];
};
C = function(e, t) {
  const s = new Set(this._leftOut);
  u(this, l, b).call(this, e, t).forEach((i) => s.delete(i.id)), this._leftOut = s, u(this, l, S).call(this, e), this._pages = [...this._pages];
};
L = function(e) {
  return (e.fullResult?.changes ?? []).filter((t) => {
    const s = u(this, l, b).call(this, e, t.propertyPath);
    return s.length > 0 && s.every((i) => this._leftOut.has(i.id));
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
      return n`<uui-tag color="positive" look="primary">Published</uui-tag>`;
    case "pending-changes":
      return n`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
    default:
      return n`<uui-tag look="secondary">Not published</uui-tag>`;
  }
};
W = function(e) {
  return e.state === "pending-changes" ? n`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>` : e.state === "draft" ? n`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>` : h;
};
U = function(e) {
  const { outcome: t } = e;
  return t ? t.error ? n`<p class="note error">${t.error}</p>` : n`<p class="note ok">${t.published ? "Saved and published." : "Saved."}</p>` : h;
};
R = function(e) {
  const t = e.result?.changes ?? [], s = e.result?.failed ?? [];
  return n`
      <uui-box headline=${e.pageName}>
        <div slot="header" class="page-header">
          ${e.document ? u(this, l, T).call(this, e) : h}
          <a href=${e.editPath} target="_blank" rel="noopener">Open page</a>
        </div>
        <uui-button
          slot="header-actions"
          compact
          look="default"
          label=${`Remove ${e.pageName} from this apply`}
          title="Leave this page out of this apply"
          ?disabled=${this._saving !== void 0}
          @click=${() => u(this, l, B).call(this, e.pageId)}
        ><uui-icon name="icon-wrong"></uui-icon></uui-button>

        ${e.loadError ? n`<p class="note error">${e.loadError}</p>` : h}
        ${t.map(
    (i) => n`<wordsmith-field-change
            class="change"
            removable
            .change=${i}
            ?disabled=${this._saving !== void 0}
            @remove=${() => u(this, l, D).call(this, e, i.propertyPath)}
          ></wordsmith-field-change>`
  )}
        ${t.length > 0 ? u(this, l, W).call(this, e) : h}

        ${s.length > 0 ? n`
              <div class="cannot">
                <strong>${s.length === 1 ? "1 fix can't" : `${s.length} fixes can't`} be applied here</strong>
                <ul>${s.map((i) => n`<li>${i.message}</li>`)}</ul>
              </div>
            ` : h}
        ${u(this, l, U).call(this, e)}
      </uui-box>
    `;
};
G = function() {
  if (this._isLoading)
    return n`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
  const e = c(this, l, f).reduce((a, r) => a + (r.result?.applied.length ?? 0), 0), t = c(this, l, f).length, s = this._pages.filter((a) => this._excluded.has(a.pageId)), i = this._pages.filter((a) => !this._excluded.has(a.pageId) && !u(this, l, A).call(this, a)), o = this._pages.filter((a) => !this._excluded.has(a.pageId)).flatMap((a) => u(this, l, L).call(this, a).map((r) => ({ page: a, change: r })));
  return n`
      <p class="summary">
        ${e === 0 ? i.length === 0 && s.length + o.length > 0 ? "You've left everything out of this apply." : "None of these fixes can be applied automatically." : n`<strong>${e}</strong> fix${e === 1 ? "" : "es"} will change <strong>${t}</strong>
              page${t === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving ? n`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>` : h}
      ${i.map((a) => u(this, l, R).call(this, a))}
      ${s.length + o.length > 0 ? n`
            <div class="removed">
              <strong>Left out of this apply</strong>
              <ul>
                ${s.map(
    (a) => n`
                    <li>
                      ${a.pageName}
                      <uui-button compact look="outline" label=${`Put ${a.pageName} back`} ?disabled=${this._saving !== void 0} @click=${() => u(this, l, F).call(this, a.pageId)}>Put back</uui-button>
                    </li>
                  `
  )}
                ${o.map(
    ({ page: a, change: r }) => n`
                    <li>
                      ${a.pageName}: ${E(r.propertyPath)}
                      <uui-button compact look="outline" label=${`Put the change to ${E(r.propertyPath)} back`} ?disabled=${this._saving !== void 0} @click=${() => u(this, l, C).call(this, a, r.propertyPath)}>Put back</uui-button>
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
    return n`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
  const e = this._isLoading || this._saving !== void 0, t = c(this, l, f).length === 0;
  return n`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== void 0} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${e || t}
        @click=${() => u(this, l, $).call(this, !1)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${c(this, l, x) || t ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${e || t || !c(this, l, x)}
        @click=${() => u(this, l, $).call(this, !0)}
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
//# sourceMappingURL=apply-fixes-modal.element-Ql5oJfho.js.map
