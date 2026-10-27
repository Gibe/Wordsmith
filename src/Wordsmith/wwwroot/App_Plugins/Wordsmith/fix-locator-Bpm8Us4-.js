const k = /^block\[(\d+)\]$/;
function A(e) {
  const n = e.split(" > ");
  if (!n[0] || n.length % 2 === 0)
    return;
  const t = [];
  for (let o = 1; o < n.length; o += 2) {
    const r = k.exec(n[o]), a = n[o + 1];
    if (!r || !a)
      return;
    t.push({ blockIndex: Number(r[1]), alias: a });
  }
  return { alias: n[0], steps: t };
}
function O(e) {
  return e.split(" > ").map((n) => {
    const t = k.exec(n);
    return t ? `block ${Number(t[1]) + 1}` : n;
  }).join(", ");
}
function m(e, n) {
  const t = [];
  if (!n)
    return t;
  for (let o = e.indexOf(n); o >= 0; o = e.indexOf(n, o + 1))
    t.push(o);
  return t;
}
function J(e, n) {
  const t = JSON.parse(JSON.stringify(e)), o = { values: t, changes: [], applied: [], failed: [] }, r = /* @__PURE__ */ new Map();
  for (const a of n)
    r.set(a.propertyPath, [...r.get(a.propertyPath) ?? [], a]);
  for (const [a, f] of r) {
    const u = N(t, a);
    if (!u) {
      for (const s of f)
        o.failed.push(g(s, "field-not-found"));
      continue;
    }
    const i = $(u.field, f);
    o.applied.push(...i.applied), o.failed.push(...i.failed), i.newText !== void 0 && (u.write(i.newText), o.changes.push({
      propertyPath: a,
      before: w(u.field.segments),
      after: w(i.newSegments),
      fixIds: i.applied
    }));
  }
  return o;
}
function L(e) {
  return [...new Set(e.changes.map((t) => t.propertyPath.split(" > ")[0]))].flatMap((t) => {
    const o = e.values.find((r) => r.alias === t && S(r));
    return o ? [{ alias: t, value: o.value }] : [];
  });
}
function d(e) {
  return typeof e == "object" && e !== null && !Array.isArray(e);
}
function S(e) {
  return !e.culture && !e.segment;
}
function v(e) {
  return {
    get: () => e.value,
    set: (n) => {
      e.value = n;
    }
  };
}
function T(e) {
  const n = e.get();
  if (typeof n == "string") {
    if (!n.trimStart().startsWith("{"))
      return;
    try {
      const t = JSON.parse(n);
      return d(t) ? { object: t, save: () => e.set(JSON.stringify(t)) } : void 0;
    } catch {
      return;
    }
  }
  return d(n) ? { object: n, save: () => {
  } } : void 0;
}
function F(e) {
  if (Array.isArray(e.contentData))
    return e.contentData;
  const n = e.blocks;
  return d(n) && Array.isArray(n.contentData) ? n.contentData : void 0;
}
function x(e, n) {
  if (Array.isArray(e))
    return e.find(
      (t) => d(t) && t.alias === n && S(t)
    );
}
function N(e, n) {
  const t = A(n), o = t ? x(e, t.alias) : void 0;
  if (!t || !o)
    return;
  let r = v(o);
  const a = [];
  for (const u of t.steps) {
    const i = T(r), s = i ? F(i.object)?.[u.blockIndex] : void 0, c = d(s) ? x(s.values, u.alias) : void 0;
    if (!i || !c)
      return;
    a.push(i.save), r = v(c);
  }
  const f = I(r);
  if (f)
    return {
      field: f.field,
      write: (u) => {
        f.set(u);
        for (const i of [...a, f.save].reverse())
          i();
      }
    };
}
function P(e) {
  return /<[a-z][^>]*>/i.test(e);
}
function I(e) {
  const n = e.get(), t = T(e);
  if (t && typeof t.object.markup == "string")
    return {
      field: y(t.object.markup),
      set: (o) => {
        t.object.markup = o;
      },
      save: t.save
    };
  if (typeof n == "string")
    return {
      field: P(n) ? y(n) : M(n),
      set: (o) => e.set(o),
      save: () => {
      }
    };
}
function M(e) {
  return { segments: [e], write: (n) => n[0] };
}
function y(e) {
  const n = document.createElement("template");
  n.innerHTML = e;
  const t = [], o = document.createTreeWalker(n.content, NodeFilter.SHOW_TEXT);
  for (let r = o.nextNode(); r; r = o.nextNode())
    r.parentElement?.closest("script, style") || t.push(r);
  return {
    segments: t.map((r) => r.data),
    write: (r) => (t.forEach((a, f) => {
      a.data = r[f];
    }), n.innerHTML)
  };
}
function b(e) {
  return e.replace(/ /g, " ");
}
function w(e) {
  return e.join(" ").replace(/\s+/g, " ").trim();
}
function $(e, n) {
  const t = [], o = e.segments.map(b), r = o.join("\0"), a = D(o), f = [];
  for (const s of n) {
    const c = b(s.originalText), l = m(r, c);
    let p;
    if (s.occurrenceIndex === void 0 || s.occurrenceIndex === null) {
      if (l.length === 1)
        p = l[0];
      else if (l.length > 1) {
        t.push(g(s, "ambiguous"));
        continue;
      }
    } else
      p = l[s.occurrenceIndex];
    if (p === void 0) {
      const j = l.length === 0 && m(o.join(""), c).length > 0;
      t.push(g(s, j ? "spans-formatting" : "text-not-found"));
      continue;
    }
    const h = E(a, p);
    f.push({ fix: s, segment: h, start: p - a[h], length: c.length });
  }
  f.sort((s, c) => s.segment - c.segment || s.start - c.start);
  const u = [];
  for (const s of f) {
    const c = u[u.length - 1];
    c && c.segment === s.segment && s.start < c.start + c.length ? t.push(g(s.fix, "overlap")) : u.push(s);
  }
  if (u.length === 0)
    return { newSegments: e.segments, applied: [], failed: t };
  const i = [...e.segments];
  for (const s of [...u].reverse()) {
    const c = i[s.segment];
    i[s.segment] = c.slice(0, s.start) + s.fix.suggestion + c.slice(s.start + s.length);
  }
  return {
    newText: e.write(i),
    newSegments: i,
    applied: u.map((s) => s.fix.id),
    failed: t
  };
}
function D(e) {
  const n = [];
  let t = 0;
  for (const o of e)
    n.push(t), t += o.length + 1;
  return n;
}
function E(e, n) {
  let t = 0;
  for (; t + 1 < e.length && e[t + 1] <= n; )
    t++;
  return t;
}
const H = {
  "field-not-found": (e) => `The field "${O(e.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (e) => `"${e.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (e) => `"${e.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (e) => `"${e.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text."
};
function g(e, n) {
  return { id: e.id, reason: n, message: H[n](e) };
}
export {
  J as a,
  L as c,
  O as d
};
//# sourceMappingURL=fix-locator-Bpm8Us4-.js.map
