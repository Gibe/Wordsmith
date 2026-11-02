const j = /^block\[(\d+)\]$/;
function P(t) {
  const n = t.split(" > ");
  if (!n[0] || n.length % 2 === 0)
    return;
  const e = [];
  for (let s = 1; s < n.length; s += 2) {
    const r = j.exec(n[s]), a = n[s + 1];
    if (!r || !a)
      return;
    e.push({ blockIndex: Number(r[1]), alias: a });
  }
  return { alias: n[0], steps: e };
}
function I(t) {
  return t.split(" > ").map((n) => {
    const e = j.exec(n);
    return e ? `block ${Number(e[1]) + 1}` : n;
  }).join(", ");
}
function y(t, n) {
  const e = [];
  if (!n)
    return e;
  for (let s = t.indexOf(n); s >= 0; s = t.indexOf(n, s + 1))
    e.push(s);
  return e;
}
function R(t, n) {
  const e = JSON.parse(JSON.stringify(t)), s = { values: e, changes: [], applied: [], failed: [] }, r = /* @__PURE__ */ new Map();
  for (const a of n)
    r.set(a.propertyPath, [...r.get(a.propertyPath) ?? [], a]);
  for (const [a, u] of r) {
    const l = M(e, a);
    if (!l) {
      for (const p of u)
        s.failed.push(m(p, "field-not-found"));
      continue;
    }
    const i = J(l.field, u);
    s.applied.push(...i.applied), s.failed.push(...i.failed), i.newText !== void 0 && (l.write(i.newText), s.changes.push({
      propertyPath: a,
      before: w(l.field.segments),
      after: w(i.newSegments),
      fixIds: i.applied
    }));
  }
  return s;
}
function z(t) {
  return [...new Set(t.changes.map((e) => e.propertyPath.split(" > ")[0]))].flatMap((e) => {
    const s = t.values.find((r) => r.alias === e && A(r));
    return s ? [{ alias: e, value: s.value }] : [];
  });
}
function g(t) {
  return typeof t == "object" && t !== null && !Array.isArray(t);
}
function A(t) {
  return !t.culture && !t.segment;
}
function b(t) {
  return {
    get: () => t.value,
    set: (n) => {
      t.value = n;
    }
  };
}
function O(t) {
  const n = t.get();
  if (typeof n == "string") {
    if (!n.trimStart().startsWith("{"))
      return;
    try {
      const e = JSON.parse(n);
      return g(e) ? { object: e, save: () => t.set(JSON.stringify(e)) } : void 0;
    } catch {
      return;
    }
  }
  return g(n) ? { object: n, save: () => {
  } } : void 0;
}
function $(t) {
  if (Array.isArray(t.contentData))
    return t.contentData;
  const n = t.blocks;
  return g(n) && Array.isArray(n.contentData) ? n.contentData : void 0;
}
function S(t, n) {
  if (Array.isArray(t))
    return t.find(
      (e) => g(e) && e.alias === n && A(e)
    );
}
function M(t, n) {
  const e = P(n), s = e ? S(t, e.alias) : void 0;
  if (!e || !s)
    return;
  let r = b(s);
  const a = [];
  for (const l of e.steps) {
    const i = O(r), p = i ? $(i.object)?.[l.blockIndex] : void 0, o = g(p) ? S(p.values, l.alias) : void 0;
    if (!i || !o)
      return;
    a.push(i.save), r = b(o);
  }
  const u = E(r);
  if (u)
    return {
      field: u.field,
      write: (l) => {
        u.set(l);
        for (const i of [...a, u.save].reverse())
          i();
      }
    };
}
function D(t) {
  return /<[a-z][^>]*>/i.test(t);
}
function E(t) {
  const n = t.get(), e = O(t);
  if (e && typeof e.object.markup == "string")
    return {
      field: k(e.object.markup),
      set: (s) => {
        e.object.markup = s;
      },
      save: e.save
    };
  if (typeof n == "string")
    return {
      field: D(n) ? k(n) : H(n),
      set: (s) => t.set(s),
      save: () => {
      }
    };
}
function H(t) {
  return { segments: [t], write: (n) => n[0] };
}
function k(t) {
  const n = document.createElement("template");
  n.innerHTML = t;
  const e = [], s = document.createTreeWalker(n.content, NodeFilter.SHOW_TEXT);
  for (let r = s.nextNode(); r; r = s.nextNode())
    r.parentElement?.closest("script, style") || e.push(r);
  return {
    segments: e.map((r) => r.data),
    write: (r) => (e.forEach((a, u) => {
      a.data = r[u];
    }), n.innerHTML)
  };
}
function T(t) {
  const n = { text: "", starts: [], ends: [] };
  for (let e = 0; e < t.length; ) {
    let s = e + 1;
    if (/\s/.test(t[e]))
      for (; s < t.length && /\s/.test(t[s]); )
        s++;
    n.text += /\s/.test(t[e]) ? " " : t[e], n.starts.push(e), n.ends.push(s), e = s;
  }
  return n;
}
function w(t) {
  return t.join(" ").replace(/\s+/g, " ").trim();
}
function J(t, n) {
  const e = [], s = t.segments.map(T), r = s.map((o) => o.text), a = r.join("\0"), u = W(r), l = [];
  for (const o of n) {
    const c = T(o.originalText).text, f = y(a, c);
    let d;
    if (o.occurrenceIndex === void 0 || o.occurrenceIndex === null) {
      if (f.length === 1)
        d = f[0];
      else if (f.length > 1) {
        e.push(m(o, "ambiguous"));
        continue;
      }
    } else
      d = f[o.occurrenceIndex];
    if (d === void 0) {
      const N = f.length === 0 && y(r.join(""), c).length > 0;
      e.push(m(o, N ? "spans-formatting" : "text-not-found"));
      continue;
    }
    const h = L(u, d), x = d - u[h], v = s[h].starts[x], F = s[h].ends[x + c.length - 1];
    l.push({ fix: o, segment: h, start: v, length: F - v });
  }
  l.sort((o, c) => o.segment - c.segment || o.start - c.start);
  const i = [];
  for (const o of l) {
    const c = i[i.length - 1];
    c && c.segment === o.segment && o.start < c.start + c.length ? e.push(m(o.fix, "overlap")) : i.push(o);
  }
  if (i.length === 0)
    return { newSegments: t.segments, applied: [], failed: e };
  const p = [...t.segments];
  for (const o of [...i].reverse()) {
    const c = p[o.segment];
    p[o.segment] = c.slice(0, o.start) + o.fix.suggestion + c.slice(o.start + o.length);
  }
  return {
    newText: t.write(p),
    newSegments: p,
    applied: i.map((o) => o.fix.id),
    failed: e
  };
}
function W(t) {
  const n = [];
  let e = 0;
  for (const s of t)
    n.push(e), e += s.length + 1;
  return n;
}
function L(t, n) {
  let e = 0;
  for (; e + 1 < t.length && t[e + 1] <= n; )
    e++;
  return e;
}
const V = {
  "field-not-found": (t) => `The field "${I(t.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (t) => `"${t.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (t) => `"${t.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (t) => `"${t.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text."
};
function m(t, n) {
  return { id: t.id, reason: n, message: V[n](t) };
}
export {
  R as a,
  z as c,
  I as d
};
//# sourceMappingURL=fix-locator-CxxtxmDz.js.map
