const O = /^block\[(\d+)\]$/;
function $(e) {
  const t = e.split(" > ");
  if (!t[0] || t.length % 2 === 0)
    return;
  const n = [];
  for (let s = 1; s < t.length; s += 2) {
    const o = O.exec(t[s]), l = t[s + 1];
    if (!o || !l)
      return;
    n.push({ blockIndex: Number(o[1]), alias: l });
  }
  return { alias: t[0], steps: n };
}
function J(e) {
  return e.split(" > ").map((t) => {
    const n = O.exec(t);
    return n ? `block ${Number(n[1]) + 1}` : t;
  }).join(", ");
}
function y(e, t) {
  const n = [];
  if (!t)
    return n;
  for (let s = e.indexOf(t); s >= 0; s = e.indexOf(t, s + 1))
    n.push(s);
  return n;
}
function _(e, t, n = []) {
  const s = JSON.parse(JSON.stringify(e)), o = { values: s, changes: [], applied: [], failed: [], rebased: [] }, l = /* @__PURE__ */ new Map();
  for (const a of t)
    l.set(a.propertyPath, [...l.get(a.propertyPath) ?? [], a]);
  for (const [a, u] of l) {
    const d = D(s, a);
    if (!d) {
      for (const c of u)
        o.failed.push(b(c, "field-not-found"));
      continue;
    }
    const i = V(
      d.field,
      u,
      n.filter((c) => c.propertyPath === a)
    );
    o.applied.push(...i.applied), o.failed.push(...i.failed), o.rebased.push(...i.rebased), i.newText !== void 0 && (d.write(i.newText), o.changes.push({
      propertyPath: a,
      before: I(d.field.segments),
      after: I(i.newSegments),
      fixIds: i.applied
    }));
  }
  return o;
}
function q(e) {
  return [...new Set(e.changes.map((n) => n.propertyPath.split(" > ")[0]))].flatMap((n) => {
    const s = e.values.find((o) => o.alias === n && A(o));
    return s ? [{ alias: n, value: s.value }] : [];
  });
}
function m(e) {
  return typeof e == "object" && e !== null && !Array.isArray(e);
}
function A(e) {
  return !e.culture && !e.segment;
}
function k(e) {
  return {
    get: () => e.value,
    set: (t) => {
      e.value = t;
    }
  };
}
function F(e) {
  const t = e.get();
  if (typeof t == "string") {
    if (!t.trimStart().startsWith("{"))
      return;
    try {
      const n = JSON.parse(t);
      return m(n) ? { object: n, save: () => e.set(JSON.stringify(n)) } : void 0;
    } catch {
      return;
    }
  }
  return m(t) ? { object: t, save: () => {
  } } : void 0;
}
function M(e) {
  if (Array.isArray(e.contentData))
    return e.contentData;
  const t = e.blocks;
  return m(t) && Array.isArray(t.contentData) ? t.contentData : void 0;
}
function T(e, t) {
  if (Array.isArray(e))
    return e.find(
      (n) => m(n) && n.alias === t && A(n)
    );
}
function D(e, t) {
  const n = $(t), s = n ? T(e, n.alias) : void 0;
  if (!n || !s)
    return;
  let o = k(s);
  const l = [];
  for (const u of n.steps) {
    const d = F(o), i = d ? M(d.object)?.[u.blockIndex] : void 0, c = m(i) ? T(i.values, u.alias) : void 0;
    if (!d || !c)
      return;
    l.push(d.save), o = k(c);
  }
  const a = H(o);
  if (a)
    return {
      field: a.field,
      write: (u) => {
        a.set(u);
        for (const d of [...l, a.save].reverse())
          d();
      }
    };
}
function E(e) {
  return /<[a-z][^>]*>/i.test(e);
}
function H(e) {
  const t = e.get(), n = F(e);
  if (n && typeof n.object.markup == "string")
    return {
      field: w(n.object.markup),
      set: (s) => {
        n.object.markup = s;
      },
      save: n.save
    };
  if (typeof t == "string")
    return {
      field: E(t) ? w(t) : W(t),
      set: (s) => e.set(s),
      save: () => {
      }
    };
}
function W(e) {
  return { segments: [e], write: (t) => t[0] };
}
function w(e) {
  const t = document.createElement("template");
  t.innerHTML = e;
  const n = [], s = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT);
  for (let o = s.nextNode(); o; o = s.nextNode())
    o.parentElement?.closest("script, style") || n.push(o);
  return {
    segments: n.map((o) => o.data),
    write: (o) => (n.forEach((l, a) => {
      l.data = o[a];
    }), t.innerHTML)
  };
}
function h(e) {
  const t = { text: "", starts: [], ends: [] };
  for (let n = 0; n < e.length; ) {
    let s = n + 1;
    if (/\s/.test(e[n]))
      for (; s < e.length && /\s/.test(e[s]); )
        s++;
    t.text += /\s/.test(e[n]) ? " " : e[n], t.starts.push(n), t.ends.push(s), n = s;
  }
  return t;
}
function I(e) {
  return e.join(" ").replace(/\s+/g, " ").trim();
}
function V(e, t, n) {
  const s = [], o = e.segments.map(h), l = o.map((r) => r.text), a = l.join("\0"), u = z(l), d = [];
  for (const r of t) {
    const p = h(r.originalText).text, g = y(a, p);
    let f;
    if (r.occurrenceIndex === void 0 || r.occurrenceIndex === null) {
      if (g.length === 1)
        f = g[0];
      else if (g.length > 1) {
        s.push(b(r, "ambiguous"));
        continue;
      }
    } else
      f = g[r.occurrenceIndex];
    if (f === void 0) {
      const L = g.length === 0 && y(l.join(""), p).length > 0;
      s.push(b(r, L ? "spans-formatting" : "text-not-found"));
      continue;
    }
    const v = C(u, f), S = f - u[v], j = o[v].starts[S], N = o[v].ends[S + p.length - 1];
    d.push({ fix: r, segment: v, start: j, length: N - j, joinedStart: f, joinedLength: p.length });
  }
  d.sort((r, p) => r.segment - p.segment || r.start - p.start);
  const i = [];
  for (const r of d) {
    const p = i[i.length - 1];
    p && p.segment === r.segment && r.start < p.start + p.length ? s.push(b(r.fix, "overlap")) : i.push(r);
  }
  if (i.length === 0)
    return { newSegments: e.segments, applied: [], failed: s, rebased: [] };
  const c = [...e.segments];
  for (const r of [...i].reverse()) {
    const p = c[r.segment];
    c[r.segment] = p.slice(0, r.start) + r.fix.suggestion + p.slice(r.start + r.length);
  }
  const x = new Set(i.map((r) => r.fix.id)), P = [...t.filter((r) => !x.has(r.id)), ...n];
  return {
    newText: e.write(c),
    newSegments: c,
    applied: i.map((r) => r.fix.id),
    failed: s,
    rebased: R(a, i, P)
  };
}
function R(e, t, n) {
  let s = e;
  for (const o of [...t].reverse())
    s = s.slice(0, o.joinedStart) + h(o.fix.suggestion).text + s.slice(o.joinedStart + o.joinedLength);
  return n.map((o) => {
    const l = h(o.originalText).text, a = y(e, l), u = o.occurrenceIndex === void 0 || o.occurrenceIndex === null ? a.length === 1 ? a[0] : void 0 : a[o.occurrenceIndex];
    if (u === void 0)
      return { id: o.id, occurrenceIndex: null };
    if (t.some((c) => c.joinedStart < u + l.length && u < c.joinedStart + c.joinedLength))
      return { id: o.id, occurrenceIndex: null };
    const d = t.filter((c) => c.joinedStart + c.joinedLength <= u).reduce((c, x) => c + h(x.fix.suggestion).text.length - x.joinedLength, 0), i = y(s, l).indexOf(u + d);
    return { id: o.id, occurrenceIndex: i >= 0 ? i : null };
  });
}
function z(e) {
  const t = [];
  let n = 0;
  for (const s of e)
    t.push(n), n += s.length + 1;
  return t;
}
function C(e, t) {
  let n = 0;
  for (; n + 1 < e.length && e[n + 1] <= t; )
    n++;
  return n;
}
const X = {
  "field-not-found": (e) => `The field "${J(e.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (e) => `"${e.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (e) => `"${e.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (e) => `"${e.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text."
};
function b(e, t) {
  return { id: e.id, reason: t, message: X[t](e) };
}
export {
  _ as a,
  q as c,
  J as d
};
//# sourceMappingURL=fix-locator-DEHrAK4-.js.map
