import { css as h } from "@umbraco-cms/backoffice/external/lit";
import { UmbTiptapExtensionApiBase as p, Extension as g } from "@umbraco-cms/backoffice/tiptap";
import { g as c, a as f, d as b, p as x, c as v, b as y } from "./grammar-checker.shared-Ddndz0Mi.js";
import { a as w, g as E } from "./ignored-words.client-BLRJJaxB.js";
import { i as m } from "./scan-result.utils-COXQOHlq.js";
const C = "[data-grammar-issue-id]", I = 250, T = 5;
let l;
function L() {
  return l ??= E().then((d) => d.canManage).catch(() => (l = void 0, !1)), l;
}
class k {
  constructor(i) {
    this.destroy = () => {
      this.#i(), this.#t.view.dom.removeEventListener("mouseover", this.#r), this.#t.view.dom.removeEventListener("mouseout", this.#n), this.#t.off("update", this.#s), this.#t.off("destroy", this.destroy), window.removeEventListener("scroll", this.#s, !0), this.#e.remove();
    }, this.#r = (s) => {
      const e = this.#d(s.target);
      e && (this.#i(), this.#m(e));
    }, this.#n = (s) => {
      this.#d(s.target) && this.#l();
    }, this.#s = () => {
      this.#i(), this.#o = void 0, this.#e.style.display = "none";
    }, this.#t = i, this.#e = document.createElement("div"), this.#e.setAttribute("role", "dialog"), this.#e.setAttribute("aria-label", "Spelling and grammar suggestion"), Object.assign(this.#e.style, {
      position: "fixed",
      zIndex: "100000",
      display: "none",
      maxWidth: "360px",
      minWidth: "220px",
      boxSizing: "border-box",
      padding: "10px 12px",
      background: "var(--uui-color-surface, #fff)",
      color: "var(--uui-color-text, #1b264f)",
      border: "1px solid var(--uui-color-border, #d8d7d9)",
      borderRadius: "8px",
      boxShadow: "0 4px 16px rgba(0, 0, 0, 0.18)",
      font: "13px/1.4 var(--uui-font-family, Lato, Helvetica, Arial, sans-serif)"
    }), this.#e.addEventListener("mouseenter", () => this.#i()), this.#e.addEventListener("mouseleave", () => this.#l()), document.body.appendChild(this.#e);
    const t = i.view.dom;
    t.addEventListener("mouseover", this.#r), t.addEventListener("mouseout", this.#n), i.on("update", this.#s), i.on("destroy", this.destroy), window.addEventListener("scroll", this.#s, !0);
  }
  #t;
  #e;
  #o;
  #a;
  #d(i) {
    return i instanceof Element ? i.closest(C) ?? void 0 : void 0;
  }
  #r;
  #n;
  #i() {
    clearTimeout(this.#a);
  }
  #l() {
    this.#i(), this.#a = setTimeout(this.#s, I);
  }
  #s;
  async #m(i) {
    const t = i.getAttribute("data-grammar-issue-id"), s = t ? c(this.#t, t) : void 0;
    if (!t || !s || t === this.#o && this.#e.style.display !== "none")
      return;
    this.#o = t;
    const e = this.#t.isEditable && m(s) && await L();
    this.#o === t && (this.#h(t, e), this.#p(i));
  }
  #h(i, t) {
    const s = c(this.#t, i);
    if (!s) {
      this.#s();
      return;
    }
    const e = document.createDocumentFragment(), r = document.createElement("div");
    Object.assign(r.style, { display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }), r.append(
      this.#u(s.issueType, s.issueType === "spelling" ? "#8a2626" : "#224d8f", s.issueType === "spelling" ? "#fbe0e0" : "#e6f0ff"),
      this.#u(s.source, "#53606c", "#eff2f5")
    ), e.appendChild(r);
    const n = document.createElement("div");
    n.textContent = s.message, e.appendChild(n);
    const o = document.createElement("div");
    Object.assign(o.style, { display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" });
    for (const a of s.suggestions.slice(0, T))
      o.appendChild(
        this.#c(a, !0, () => {
          f(this.#t, i, a), this.#s();
        })
      );
    t && o.appendChild(
      this.#c("Ignore word", !1, async () => {
        this.#s();
        try {
          await w(s.originalText);
        } catch {
          return;
        }
        const a = s.originalText.trim().toLowerCase();
        b(
          this.#t,
          (u) => m(u) && u.originalText.trim().toLowerCase() === a
        );
      })
    ), o.childElementCount > 0 && e.appendChild(o), this.#e.replaceChildren(e), this.#e.style.display = "block";
  }
  #u(i, t, s) {
    const e = document.createElement("span");
    return e.textContent = i, Object.assign(e.style, {
      color: t,
      background: s,
      borderRadius: "999px",
      padding: "1px 8px",
      fontSize: "11px",
      fontWeight: "600",
      textTransform: "capitalize"
    }), e;
  }
  #c(i, t, s) {
    const e = document.createElement("button");
    return e.type = "button", e.textContent = i, Object.assign(e.style, {
      cursor: "pointer",
      padding: "3px 10px",
      borderRadius: "4px",
      font: "inherit",
      border: t ? "1px solid #1b6a44" : "1px solid var(--uui-color-border-standalone, #c2c2c2)",
      background: t ? "#e9f8ef" : "var(--uui-color-surface, #fff)",
      color: t ? "#1b6a44" : "inherit",
      fontWeight: t ? "700" : "400"
    }), e.addEventListener("mousedown", (r) => r.preventDefault()), e.addEventListener("click", s), e;
  }
  #p(i) {
    const t = i.getBoundingClientRect(), s = this.#e.getBoundingClientRect(), e = 6, n = t.bottom + e + s.height <= window.innerHeight ? t.bottom + e : Math.max(e, t.top - e - s.height), o = Math.min(Math.max(e, t.left), Math.max(e, window.innerWidth - s.width - e));
    this.#e.style.top = `${n}px`, this.#e.style.left = `${o}px`;
  }
}
class O extends p {
  getStyles() {
    return h`
      .umb-grammar-issue {
        cursor: help;
      }

      /* Spelling issues (Hunspell, in-process): dotted red underline. */
      .umb-grammar-issue--spelling {
        border-bottom: 2px dotted #d44f4f;
        background: color-mix(in srgb, #d44f4f 14%, transparent);
      }

      /* Grammar issues (Umbraco.AI): solid blue underline, distinct from spelling. */
      .umb-grammar-issue--grammar {
        border-bottom: 2px solid #4a7fe7;
        background: color-mix(in srgb, #4a7fe7 16%, transparent);
      }

      /* Fallback styling by issueType, kept for issues without a source (e.g. legacy data). */
      .umb-grammar-issue--style,
      .umb-grammar-issue--other {
        border-bottom: 2px solid #49a36d;
        background: color-mix(in srgb, #49a36d 16%, transparent);
      }
    `;
  }
  getTiptapExtensions() {
    return [
      g.create({
        name: "wordsmithGrammarChecker",
        addStorage() {
          return y();
        },
        addProseMirrorPlugins() {
          return [v()];
        },
        onCreate() {
          new k(this.editor);
        },
        onUpdate() {
          x(this.editor);
        }
      })
    ];
  }
}
export {
  O as default
};
//# sourceMappingURL=grammar-checker.tiptap-api-BVPIFHp0.js.map
