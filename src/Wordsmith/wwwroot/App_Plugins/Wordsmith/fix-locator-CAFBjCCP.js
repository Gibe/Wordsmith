const I = /^block\[(\d+)\]$/;
function F(e) {
  const t = e.split(" > ");
  if (!t[0] || t.length % 2 === 0)
    return;
  const s = [];
  for (let o = 1; o < t.length; o += 2) {
    const n = I.exec(t[o]), a = t[o + 1];
    if (!n || !a)
      return;
    s.push({ blockIndex: Number(n[1]), alias: a });
  }
  return { alias: t[0], steps: s };
}
function N(e) {
  return e.split(" > ").map((t) => {
    const s = I.exec(t);
    return s ? `block ${Number(s[1]) + 1}` : t;
  }).join(", ");
}
function b(e, t) {
  const s = [];
  if (!t)
    return s;
  for (let o = e.indexOf(t); o >= 0; o = e.indexOf(t, o + 1))
    s.push(o);
  return s;
}
function R(e, t, s = []) {
  const o = JSON.parse(JSON.stringify(e)), n = { values: o, changes: [], applied: [], failed: [], rebased: [] }, a = /* @__PURE__ */ new Map();
  for (const r of t)
    a.set(r.propertyPath, [...a.get(r.propertyPath) ?? [], r]);
  for (const [r, c] of a) {
    const u = $(o, r);
    if (!u) {
      for (const d of c)
        n.failed.push(h(d, "field-not-found"));
      continue;
    }
    const l = H(
      u.field,
      c,
      s.filter((d) => d.propertyPath === r)
    );
    n.applied.push(...l.applied), n.failed.push(...l.failed), n.rebased.push(...l.rebased), l.newText !== void 0 && (u.write(l.newText), n.changes.push({
      propertyPath: r,
      before: T(u.field.segments),
      after: T(l.newSegments),
      fixIds: l.applied
    }));
  }
  return n;
}
function z(e) {
  return [...new Set(e.changes.map((s) => s.propertyPath.split(" > ")[0]))].flatMap((s) => {
    const o = e.values.find((n) => n.alias === s && O(n));
    return o ? [{ alias: s, value: o.value }] : [];
  });
}
function g(e) {
  return typeof e == "object" && e !== null && !Array.isArray(e);
}
function O(e) {
  return !e.culture && !e.segment;
}
function w(e) {
  return {
    get: () => e.value,
    set: (t) => {
      e.value = t;
    }
  };
}
function P(e) {
  const t = e.get();
  if (typeof t == "string") {
    if (!t.trimStart().startsWith("{"))
      return;
    try {
      const s = JSON.parse(t);
      return g(s) ? { object: s, save: () => e.set(JSON.stringify(s)) } : void 0;
    } catch {
      return;
    }
  }
  return g(t) ? { object: t, save: () => {
  } } : void 0;
}
function L(e) {
  if (Array.isArray(e.contentData))
    return e.contentData;
  const t = e.blocks;
  return g(t) && Array.isArray(t.contentData) ? t.contentData : void 0;
}
function j(e, t) {
  if (Array.isArray(e))
    return e.find(
      (s) => g(s) && s.alias === t && O(s)
    );
}
function $(e, t) {
  const s = F(t), o = s ? j(e, s.alias) : void 0;
  if (!s || !o)
    return;
  let n = w(o);
  const a = [];
  for (const c of s.steps) {
    const u = P(n), l = u ? L(u.object)?.[c.blockIndex] : void 0, d = g(l) ? j(l.values, c.alias) : void 0;
    if (!u || !d)
      return;
    a.push(u.save), n = w(d);
  }
  const r = J(n);
  if (r)
    return {
      field: r.field,
      write: (c) => {
        r.set(c);
        for (const u of [...a, r.save].reverse())
          u();
      }
    };
}
function E(e) {
  return /<[a-z][^>]*>/i.test(e);
}
function J(e) {
  const t = e.get(), s = P(e);
  if (s && typeof s.object.markup == "string")
    return {
      field: k(s.object.markup),
      set: (o) => {
        s.object.markup = o;
      },
      save: s.save
    };
  if (typeof t == "string")
    return {
      field: E(t) ? k(t) : M(t),
      set: (o) => e.set(o),
      save: () => {
      }
    };
}
function M(e) {
  return { segments: [e], write: (t) => t[0] };
}
function k(e) {
  const t = document.createElement("template");
  t.innerHTML = e;
  const s = [], o = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT);
  for (let n = o.nextNode(); n; n = o.nextNode())
    n.parentElement?.closest("script, style") || s.push(n);
  return {
    segments: s.map((n) => n.data),
    write: (n) => (s.forEach((a, r) => {
      a.data = n[r];
    }), t.innerHTML)
  };
}
function x(e) {
  return e.replace(/\s+/g, " ");
}
function D(e) {
  const t = { text: "", segment: [], start: [], end: [] }, s = (o, n, a) => {
    const r = t.text.length - 1;
    if (r >= 0 && t.text[r] === " ") {
      t.segment[r] !== o && (t.segment[r] = -1), t.end[r] = a;
      return;
    }
    t.text += " ", t.segment.push(o), t.start.push(n), t.end.push(a);
  };
  return e.forEach((o, n) => {
    n > 0 && s(-1, 0, 0);
    for (let a = 0; a < o.length; )
      if (/\s/.test(o[a])) {
        let r = a + 1;
        for (; r < o.length && /\s/.test(o[r]); )
          r++;
        s(n, a, r), a = r;
      } else
        t.text += o[a], t.segment.push(n), t.start.push(a), t.end.push(a + 1), a++;
  }), t;
}
function T(e) {
  return e.join(" ").replace(/\s+/g, " ").trim();
}
function H(e, t, s) {
  const o = [], n = D(e.segments), a = n.text, r = [];
  for (const i of t) {
    const f = x(i.originalText), m = b(a, f);
    let p;
    if (i.occurrenceIndex === void 0 || i.occurrenceIndex === null) {
      if (m.length === 1)
        p = m[0];
      else if (m.length > 1) {
        o.push(h(i, "ambiguous"));
        continue;
      }
    } else
      p = m[i.occurrenceIndex];
    if (p === void 0) {
      o.push(h(i, "text-not-found"));
      continue;
    }
    const y = p + f.length - 1, v = n.segment[p];
    if (v < 0 || n.segment.slice(p, y + 1).some((A) => A !== v)) {
      o.push(h(i, "spans-formatting"));
      continue;
    }
    const S = n.start[p];
    r.push({ fix: i, segment: v, start: S, length: n.end[y] - S, joinedStart: p, joinedLength: f.length });
  }
  r.sort((i, f) => i.segment - f.segment || i.start - f.start);
  const c = [];
  for (const i of r) {
    const f = c[c.length - 1];
    f && f.segment === i.segment && i.start < f.start + f.length ? o.push(h(i.fix, "overlap")) : c.push(i);
  }
  if (c.length === 0)
    return { newSegments: e.segments, applied: [], failed: o, rebased: [] };
  const u = [...e.segments];
  for (const i of [...c].reverse()) {
    const f = u[i.segment];
    u[i.segment] = f.slice(0, i.start) + i.fix.suggestion + f.slice(i.start + i.length);
  }
  const l = new Set(c.map((i) => i.fix.id)), d = [...t.filter((i) => !l.has(i.id)), ...s];
  return {
    newText: e.write(u),
    newSegments: u,
    applied: c.map((i) => i.fix.id),
    failed: o,
    rebased: W(a, c, d)
  };
}
function W(e, t, s) {
  let o = e;
  for (const n of [...t].reverse())
    o = o.slice(0, n.joinedStart) + x(n.fix.suggestion) + o.slice(n.joinedStart + n.joinedLength);
  return s.map((n) => {
    const a = x(n.originalText), r = b(e, a), c = n.occurrenceIndex === void 0 || n.occurrenceIndex === null ? r.length === 1 ? r[0] : void 0 : r[n.occurrenceIndex];
    if (c === void 0)
      return { id: n.id, occurrenceIndex: null };
    if (t.some((d) => d.joinedStart < c + a.length && c < d.joinedStart + d.joinedLength))
      return { id: n.id, occurrenceIndex: null };
    const u = t.filter((d) => d.joinedStart + d.joinedLength <= c).reduce((d, i) => d + x(i.fix.suggestion).length - i.joinedLength, 0), l = b(o, a).indexOf(c + u);
    return { id: n.id, occurrenceIndex: l >= 0 ? l : null };
  });
}
const V = {
  "field-not-found": (e) => `The field "${N(e.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (e) => `"${e.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (e) => `"${e.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (e) => `"${e.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text."
};
function h(e, t) {
  return { id: e.id, reason: t, message: V[t](e) };
}
export {
  R as a,
  z as c,
  N as d
};
//# sourceMappingURL=fix-locator-CAFBjCCP.js.map
