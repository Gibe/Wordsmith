function s(e) {
  return !!e.originalText && e.suggestions.some((t) => t.length > 0);
}
function i(e) {
  return [...new Set(e.suggestions.filter((t) => t.length > 0))];
}
function g(e, t) {
  return {
    id: e.id,
    pageId: e.pageId,
    pageName: e.pageName,
    editPath: e.editPath,
    propertyPath: e.issue.propertyAlias,
    originalText: e.issue.originalText,
    suggestion: t,
    occurrenceIndex: e.issue.occurrenceIndex
  };
}
function r(e) {
  return {
    id: e.id,
    propertyPath: e.propertyPath,
    originalText: e.originalText,
    suggestion: e.suggestion,
    occurrenceIndex: e.occurrenceIndex
  };
}
function o(e) {
  const t = /* @__PURE__ */ new Map();
  for (const n of e) {
    const a = t.get(n.pageId) ?? { pageId: n.pageId, pageName: n.pageName, editPath: n.editPath, choices: [] };
    a.choices.push(n), t.set(n.pageId, a);
  }
  return [...t.values()];
}
function u(e) {
  return { fixes: e.length, pages: new Set(e.map((t) => t.pageId)).size };
}
export {
  r as a,
  i as b,
  o as g,
  s as i,
  u as s,
  g as t
};
//# sourceMappingURL=fix-basket-BVviR5hL.js.map
