function u(e) {
  return !!e.originalText && e.suggestions.some((n) => n.length > 0);
}
function c(e) {
  return [...new Set(e.suggestions.filter((n) => n.length > 0))];
}
function g(e, n) {
  return {
    id: e.id,
    pageId: e.pageId,
    pageName: e.pageName,
    editPath: e.editPath,
    propertyPath: e.issue.propertyAlias,
    originalText: e.issue.originalText,
    suggestion: n,
    occurrenceIndex: e.issue.occurrenceIndex
  };
}
function p(e) {
  return {
    id: e.id,
    propertyPath: e.propertyPath,
    originalText: e.originalText,
    suggestion: e.suggestion,
    occurrenceIndex: e.occurrenceIndex
  };
}
function d(e, n) {
  const t = new Map(e.map((a) => [a.id, a])), s = /* @__PURE__ */ new Map();
  for (const [a, i] of n) {
    const r = t.get(a);
    r && s.set(a, g(r, i.suggestion));
  }
  return s.size === n.size && [...s].every(([a, i]) => n.get(a)?.occurrenceIndex === i.occurrenceIndex) ? n : s;
}
function f(e) {
  const n = /* @__PURE__ */ new Map();
  for (const t of e) {
    const s = n.get(t.pageId) ?? { pageId: t.pageId, pageName: t.pageName, editPath: t.editPath, choices: [] };
    s.choices.push(t), n.set(t.pageId, s);
  }
  return [...n.values()];
}
function x(e) {
  return { fixes: e.length, pages: new Set(e.map((n) => n.pageId)).size };
}
export {
  c as a,
  p as b,
  f as g,
  u as i,
  d as r,
  x as s,
  g as t
};
//# sourceMappingURL=fix-basket-DBfkszst.js.map
