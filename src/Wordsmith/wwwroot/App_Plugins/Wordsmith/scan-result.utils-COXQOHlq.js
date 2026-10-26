function u(t) {
  return t.source === "Hunspell" && t.issueType === "spelling" && !!t.originalText;
}
function g(t, n) {
  const r = n.trim().toLowerCase(), a = (e) => u(e) && e.originalText.trim().toLowerCase() === r;
  let o = 0;
  const i = t.pages.flatMap((e) => {
    const s = e.issues.filter((l) => !a(l));
    return o += e.issues.length - s.length, s.length === 0 ? [] : [{ ...e, issues: s, issueCount: s.length }];
  });
  return { ...t, pages: i, totalIssues: Math.max(0, t.totalIssues - o) };
}
export {
  u as i,
  g as w
};
//# sourceMappingURL=scan-result.utils-COXQOHlq.js.map
