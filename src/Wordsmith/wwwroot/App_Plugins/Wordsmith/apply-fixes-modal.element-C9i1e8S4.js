import { html as d, nothing as v, css as re, state as S, customElement as ae } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement as oe } from "@umbraco-cms/backoffice/modal";
import { DocumentService as P, DocumentVariantStateModel as z } from "@umbraco-cms/backoffice/external/backend-api";
import { tryExecute as E, UmbApiError as le } from "@umbraco-cms/backoffice/resources";
import { g as ue, a as ce } from "./fix-basket-BVviR5hL.js";
import { w as de } from "./wordsmith-styles-DOm0LlAo.js";
const U = " > ", J = /^block\[(\d+)\]$/, G = "\0";
function pe(e) {
  const t = e.split(U);
  if (!t[0] || t.length % 2 === 0)
    return;
  const s = [];
  for (let i = 1; i < t.length; i += 2) {
    const n = J.exec(t[i]), a = t[i + 1];
    if (!n || !a)
      return;
    s.push({ blockIndex: Number(n[1]), alias: a });
  }
  return { alias: t[0], steps: s };
}
function R(e) {
  return e.split(U).map((t) => {
    const s = J.exec(t);
    return s ? `block ${Number(s[1]) + 1}` : t;
  }).join(", ");
}
function D(e, t) {
  const s = [];
  if (!t)
    return s;
  for (let i = e.indexOf(t); i >= 0; i = e.indexOf(t, i + 1))
    s.push(i);
  return s;
}
function he(e, t) {
  const s = JSON.parse(JSON.stringify(e)), i = { values: s, changes: [], applied: [], failed: [] }, n = /* @__PURE__ */ new Map();
  for (const a of t)
    n.set(a.propertyPath, [...n.get(a.propertyPath) ?? [], a]);
  for (const [a, r] of n) {
    const o = me(s, a);
    if (!o) {
      for (const l of r)
        i.failed.push($(l, "field-not-found"));
      continue;
    }
    const u = ye(o.field, r);
    i.applied.push(...u.applied), i.failed.push(...u.failed), u.newText !== void 0 && (o.write(u.newText), i.changes.push({
      propertyPath: a,
      before: W(o.field.segments),
      after: W(u.newSegments),
      fixIds: u.applied
    }));
  }
  return i;
}
function _(e) {
  return typeof e == "object" && e !== null && !Array.isArray(e);
}
function fe(e) {
  return !e.culture && !e.segment;
}
function F(e) {
  return {
    get: () => e.value,
    set: (t) => {
      e.value = t;
    }
  };
}
function V(e) {
  const t = e.get();
  if (typeof t == "string") {
    if (!t.trimStart().startsWith("{"))
      return;
    try {
      const s = JSON.parse(t);
      return _(s) ? { object: s, save: () => e.set(JSON.stringify(s)) } : void 0;
    } catch {
      return;
    }
  }
  return _(t) ? { object: t, save: () => {
  } } : void 0;
}
function ge(e) {
  if (Array.isArray(e.contentData))
    return e.contentData;
  const t = e.blocks;
  return _(t) && Array.isArray(t.contentData) ? t.contentData : void 0;
}
function C(e, t) {
  if (Array.isArray(e))
    return e.find(
      (s) => _(s) && s.alias === t && fe(s)
    );
}
function me(e, t) {
  const s = pe(t), i = s ? C(e, s.alias) : void 0;
  if (!s || !i)
    return;
  let n = F(i);
  const a = [];
  for (const o of s.steps) {
    const u = V(n), l = u ? ge(u.object)?.[o.blockIndex] : void 0, p = _(l) ? C(l.values, o.alias) : void 0;
    if (!u || !p)
      return;
    a.push(u.save), n = F(p);
  }
  const r = be(n);
  if (r)
    return {
      field: r.field,
      write: (o) => {
        r.set(o);
        for (const u of [...a, r.save].reverse())
          u();
      }
    };
}
function ve(e) {
  return /<[a-z][^>]*>/i.test(e);
}
function be(e) {
  const t = e.get(), s = V(e);
  if (s && typeof s.object.markup == "string")
    return {
      field: L(s.object.markup),
      set: (i) => {
        s.object.markup = i;
      },
      save: s.save
    };
  if (typeof t == "string")
    return {
      field: ve(t) ? L(t) : xe(t),
      set: (i) => e.set(i),
      save: () => {
      }
    };
}
function xe(e) {
  return { segments: [e], write: (t) => t[0] };
}
function L(e) {
  const t = document.createElement("template");
  t.innerHTML = e;
  const s = [], i = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT);
  for (let n = i.nextNode(); n; n = i.nextNode())
    n.parentElement?.closest("script, style") || s.push(n);
  return {
    segments: s.map((n) => n.data),
    write: (n) => (s.forEach((a, r) => {
      a.data = n[r];
    }), t.innerHTML)
  };
}
function B(e) {
  return e.replace(/ /g, " ");
}
function W(e) {
  return e.join(" ").replace(/\s+/g, " ").trim();
}
function ye(e, t) {
  const s = [], i = e.segments.map(B), n = i.join(G), a = _e(i), r = [];
  for (const l of t) {
    const p = B(l.originalText), x = D(n, p);
    let y;
    if (l.occurrenceIndex === void 0 || l.occurrenceIndex === null) {
      if (x.length === 1)
        y = x[0];
      else if (x.length > 1) {
        s.push($(l, "ambiguous"));
        continue;
      }
    } else
      y = x[l.occurrenceIndex];
    if (y === void 0) {
      const ne = x.length === 0 && D(i.join(""), p).length > 0;
      s.push($(l, ne ? "spans-formatting" : "text-not-found"));
      continue;
    }
    const O = we(a, y);
    r.push({ fix: l, segment: O, start: y - a[O], length: p.length });
  }
  r.sort((l, p) => l.segment - p.segment || l.start - p.start);
  const o = [];
  for (const l of r) {
    const p = o[o.length - 1];
    p && p.segment === l.segment && l.start < p.start + p.length ? s.push($(l.fix, "overlap")) : o.push(l);
  }
  if (o.length === 0)
    return { newSegments: e.segments, applied: [], failed: s };
  const u = [...e.segments];
  for (const l of [...o].reverse()) {
    const p = u[l.segment];
    u[l.segment] = p.slice(0, l.start) + l.fix.suggestion + p.slice(l.start + l.length);
  }
  return {
    newText: e.write(u),
    newSegments: u,
    applied: o.map((l) => l.fix.id),
    failed: s
  };
}
function _e(e) {
  const t = [];
  let s = 0;
  for (const i of e)
    t.push(s), s += i.length + G.length;
  return t;
}
function we(e, t) {
  let s = 0;
  for (; s + 1 < e.length && e[s + 1] <= t; )
    s++;
  return s;
}
const $e = {
  "field-not-found": (e) => `The field "${R(e.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (e) => `"${e.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (e) => `"${e.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (e) => `"${e.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text."
};
function $(e, t) {
  return { id: e.id, reason: t, message: $e[t](e) };
}
function A(e) {
  return e.match(/\s+|[^\s]+/g) ?? [];
}
function ke(e, t) {
  const s = A(e), i = A(t);
  let n = 0;
  for (; n < s.length && n < i.length && s[n] === i[n]; )
    n++;
  let a = s.length, r = i.length;
  for (; a > n && r > n && s[a - 1] === i[r - 1]; )
    a--, r--;
  const o = [];
  f(o, "same", s.slice(0, n).join(""));
  for (const u of Se(s.slice(n, a), i.slice(n, r)))
    f(o, u.type, u.text);
  return f(o, "same", s.slice(a).join("")), o;
}
function Se(e, t) {
  const s = Array.from({ length: e.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let r = e.length - 1; r >= 0; r--)
    for (let o = t.length - 1; o >= 0; o--)
      s[r][o] = e[r] === t[o] ? s[r + 1][o + 1] + 1 : Math.max(s[r + 1][o], s[r][o + 1]);
  const i = [];
  let n = 0, a = 0;
  for (; n < e.length && a < t.length; )
    e[n] === t[a] ? (f(i, "same", e[n]), n++, a++) : s[n + 1][a] >= s[n][a + 1] ? f(i, "del", e[n++]) : f(i, "ins", t[a++]);
  for (; n < e.length; )
    f(i, "del", e[n++]);
  for (; a < t.length; )
    f(i, "ins", t[a++]);
  return i;
}
function f(e, t, s) {
  if (!s)
    return;
  const i = e[e.length - 1];
  i && i.type === t ? i.text += s : e.push({ type: t, text: s });
}
function Pe(e) {
  return e.filter((t) => t.type !== "ins");
}
function Ee(e) {
  return e.filter((t) => t.type !== "del");
}
function Ae(e, t = 6) {
  return e.every((s) => s.type === "same") ? [...e] : e.map((s, i) => {
    if (s.type !== "same")
      return s;
    const n = A(s.text), a = i === 0, r = i === e.length - 1, o = a ? 0 : t * 2, u = r ? 0 : t * 2;
    if (n.length <= o + u + 2)
      return s;
    const l = a ? "" : n.slice(0, o).join(""), p = r ? "" : n.slice(n.length - u).join("");
    return { type: "same", text: `${a ? "" : l}…${r ? "" : p}` };
  });
}
var Te = Object.defineProperty, Ne = Object.getOwnPropertyDescriptor, q = (e) => {
  throw TypeError(e);
}, w = (e, t, s, i) => {
  for (var n = i > 1 ? void 0 : i ? Ne(t, s) : t, a = e.length - 1, r; a >= 0; a--)
    (r = e[a]) && (n = (i ? r(t, s, n) : r(n)) || n);
  return i && n && Te(t, s, n), n;
}, I = (e, t, s) => t.has(e) || q("Cannot " + s), g = (e, t, s) => (I(e, t, "read from private field"), s ? s.call(e) : t.get(e)), H = (e, t, s) => t.has(e) ? q("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, s), je = (e, t, s, i) => (I(e, t, "write to private field"), t.set(e, s), s), h = (e, t, s) => (I(e, t, "access private method"), s), k, c, X, b, T, N, Y, j, K, Q, Z, ee, te, se, ie;
function Me(e) {
  const t = e.variants.map((i) => i.state), s = e.variants.filter((i) => i.state === z.PUBLISHED);
  return t.includes(z.PUBLISHED_PENDING_CHANGES) ? { state: "pending-changes", publish: { eligible: !1, cultures: [] } } : s.length > 0 ? { state: "published", publish: { eligible: !0, cultures: s.map((i) => i.culture ?? null) } } : { state: "draft", publish: { eligible: !1, cultures: [] } };
}
function M(e) {
  if (le.isUmbApiError(e)) {
    if (e.status === 403)
      return "You don't have permission to do that on this page.";
    const t = e.problemDetails;
    return (t?.errors ? Object.values(t.errors).flat().join(" ") : "") || t?.detail || t?.title || e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}
let m = class extends oe {
  constructor() {
    super(...arguments), H(this, c), this._pages = [], this._isLoading = !0, this._finished = !1, H(this, k, !1);
  }
  updated() {
    !g(this, k) && this.data?.fixes && (je(this, k, !0), h(this, c, X).call(this, this.data.fixes));
  }
  render() {
    return d`
      <umb-body-layout headline="Apply fixes">
        <div id="main">${h(this, c, se).call(this)}</div>
        ${h(this, c, ie).call(this)}
      </umb-body-layout>
    `;
  }
};
k = /* @__PURE__ */ new WeakMap();
c = /* @__PURE__ */ new WeakSet();
X = async function(e) {
  const t = ue(e).map((s) => ({
    ...s,
    state: "draft",
    publish: { eligible: !1, cultures: [] }
  }));
  await Promise.all(
    t.map(async (s) => {
      const { data: i, error: n } = await E(
        this,
        P.getDocumentById({ path: { id: s.pageId } }),
        { disableNotifications: !0 }
      );
      if (n || !i) {
        s.loadError = n ? M(n) : "The page could not be loaded.";
        return;
      }
      s.document = i, s.result = he(i.values, s.choices.map(ce)), Object.assign(s, Me(i));
    })
  ), this._pages = t, this._isLoading = !1;
};
b = function() {
  return this._pages.filter((e) => (e.result?.changes.length ?? 0) > 0);
};
T = function() {
  return g(this, c, b).some((e) => e.publish.eligible);
};
N = async function(e) {
  const t = g(this, c, b);
  this._saving = { done: 0, total: t.length };
  for (const i of t)
    i.outcome = await h(this, c, Y).call(this, i, e), this._saving = { done: this._saving.done + 1, total: t.length }, this._pages = [...this._pages];
  this._saving = void 0;
  const s = {
    appliedIds: t.filter((i) => i.outcome?.saved).flatMap((i) => i.result?.applied ?? []),
    savedPages: t.filter((i) => i.outcome?.saved).length,
    publishedPages: t.filter((i) => i.outcome?.published).length,
    failedPages: t.filter((i) => i.outcome?.error).map((i) => ({ pageName: i.pageName, message: i.outcome?.error ?? "" }))
  };
  this.value = s, s.failedPages.length === 0 ? this._submitModal() : this._finished = !0;
};
Y = async function(e, t) {
  const { document: s, result: i } = e;
  if (!s || !i)
    return { saved: !1, published: !1, error: e.loadError ?? "The page could not be loaded." };
  const n = await E(
    this,
    P.putDocumentById({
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
  if (n.error)
    return { saved: !1, published: !1, error: M(n.error) };
  if (!t || !e.publish.eligible)
    return { saved: !0, published: !1 };
  const a = await E(
    this,
    P.putDocumentByIdPublish({
      path: { id: e.pageId },
      body: { publishSchedules: e.publish.cultures.map((r) => ({ culture: r })) }
    }),
    { disableNotifications: !0 }
  );
  return a.error ? { saved: !0, published: !1, error: `Saved, but publishing failed: ${M(a.error)}` } : { saved: !0, published: !0 };
};
j = function(e) {
  return e.type === "del" ? d`<del>${e.text}</del>` : e.type === "ins" ? d`<ins>${e.text}</ins>` : e.text;
};
K = function(e) {
  const t = Ae(ke(e.before, e.after), 8);
  return d`
      <div class="change">
        <div class="field">${R(e.propertyPath)}</div>
        <div class="pair">
          <div>
            <span class="label">Before</span>
            <p class="diff">${Pe(t).map((s) => h(this, c, j).call(this, s))}</p>
          </div>
          <div>
            <span class="label">After</span>
            <p class="diff">${Ee(t).map((s) => h(this, c, j).call(this, s))}</p>
          </div>
        </div>
      </div>
    `;
};
Q = function(e) {
  switch (e.state) {
    case "published":
      return d`<uui-tag color="positive" look="primary">Published</uui-tag>`;
    case "pending-changes":
      return d`<uui-tag color="warning" look="primary">Unpublished changes</uui-tag>`;
    default:
      return d`<uui-tag look="secondary">Not published</uui-tag>`;
  }
};
Z = function(e) {
  return e.state === "pending-changes" ? d`<p class="note warning">
        Someone has unpublished changes on this page. The fixes will be saved, but the page won't be published, so those
        changes don't go live by accident.
      </p>` : e.state === "draft" ? d`<p class="note">This page isn't published, so the fixes will be saved as a draft.</p>` : v;
};
ee = function(e) {
  const { outcome: t } = e;
  return t ? t.error ? d`<p class="note error">${t.error}</p>` : d`<p class="note ok">${t.published ? "Saved and published." : "Saved."}</p>` : v;
};
te = function(e) {
  const t = e.result?.changes ?? [], s = e.result?.failed ?? [];
  return d`
      <uui-box headline=${e.pageName}>
        <div slot="header" class="page-header">
          ${e.document ? h(this, c, Q).call(this, e) : v}
          <a href=${e.editPath} target="_blank" rel="noopener">Open page</a>
        </div>

        ${e.loadError ? d`<p class="note error">${e.loadError}</p>` : v}
        ${t.map((i) => h(this, c, K).call(this, i))}
        ${t.length > 0 ? h(this, c, Z).call(this, e) : v}

        ${s.length > 0 ? d`
              <div class="cannot">
                <strong>${s.length === 1 ? "1 fix can't" : `${s.length} fixes can't`} be applied here</strong>
                <ul>${s.map((i) => d`<li>${i.message}</li>`)}</ul>
              </div>
            ` : v}
        ${h(this, c, ee).call(this, e)}
      </uui-box>
    `;
};
se = function() {
  if (this._isLoading)
    return d`<p class="status loading"><uui-loader-circle></uui-loader-circle> Loading the pages...</p>`;
  const e = g(this, c, b).reduce((s, i) => s + (i.result?.applied.length ?? 0), 0), t = g(this, c, b).length;
  return d`
      <p class="summary">
        ${e === 0 ? "None of these fixes can be applied automatically." : d`<strong>${e}</strong> fix${e === 1 ? "" : "es"} will change <strong>${t}</strong>
              page${t === 1 ? "" : "s"}. Check the changes, then save.`}
      </p>
      ${this._saving ? d`<p class="status loading"><uui-loader-circle></uui-loader-circle> Saving page ${Math.min(this._saving.done + 1, this._saving.total)} of ${this._saving.total}...</p>` : v}
      ${this._pages.map((s) => h(this, c, te).call(this, s))}
    `;
};
ie = function() {
  if (this._finished)
    return d`<uui-button slot="actions" look="primary" color="positive" label="Done" @click=${() => this._submitModal()}>Done</uui-button>`;
  const e = this._isLoading || this._saving !== void 0, t = g(this, c, b).length === 0;
  return d`
      <uui-button slot="actions" label="Cancel" ?disabled=${this._saving !== void 0} @click=${() => this._rejectModal()}>Cancel</uui-button>
      <uui-button
        slot="actions"
        look="secondary"
        color="positive"
        label="Save"
        ?disabled=${e || t}
        @click=${() => h(this, c, N).call(this, !1)}
      >Save</uui-button>
      <uui-button
        slot="actions"
        look="primary"
        color="positive"
        label="Save and publish"
        title=${g(this, c, T) || t ? "" : "None of these pages is published, so there is nothing to publish."}
        ?disabled=${e || t || !g(this, c, T)}
        @click=${() => h(this, c, N).call(this, !0)}
      >Save and publish</uui-button>
    `;
};
m.styles = [
  de,
  re`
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

      .field {
        font-size: 12px;
        text-transform: uppercase;
        color: var(--uui-color-text-alt, #53606c);
        margin-bottom: var(--uui-size-space-2, 6px);
      }

      .pair {
        display: grid;
        gap: var(--uui-size-space-3, 8px);
      }

      .label {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: var(--uui-color-text-alt, #53606c);
      }

      .diff {
        margin: 2px 0 0;
        padding: var(--uui-size-space-3, 8px) var(--uui-size-space-4, 12px);
        border-radius: var(--uui-border-radius, 3px);
        background: var(--uui-color-surface-alt, #f3f5f7);
        line-height: 1.6;
        overflow-wrap: anywhere;
      }

      del {
        background: var(--wordsmith-spelling-bg);
        color: var(--wordsmith-flagged);
        text-decoration: line-through;
        border-radius: 2px;
      }

      ins {
        background: var(--wordsmith-style-bg);
        color: var(--wordsmith-suggested);
        font-weight: 700;
        text-decoration: none;
        border-radius: 2px;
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
w([
  S()
], m.prototype, "_pages", 2);
w([
  S()
], m.prototype, "_isLoading", 2);
w([
  S()
], m.prototype, "_saving", 2);
w([
  S()
], m.prototype, "_finished", 2);
m = w([
  ae("wordsmith-apply-fixes-modal")
], m);
const Le = m;
export {
  m as WordsmithApplyFixesModalElement,
  Le as default
};
//# sourceMappingURL=apply-fixes-modal.element-C9i1e8S4.js.map
