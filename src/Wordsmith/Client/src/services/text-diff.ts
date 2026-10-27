/** One run of a word-by-word comparison: text only in `before` (del), only in `after` (ins), or in both (same). */
export interface DiffPart {
  type: "same" | "del" | "ins";
  text: string;
}

/** Splits text into words and the whitespace between them, so joining the tokens gives the text back exactly. */
function tokenize(text: string): Array<string> {
  return text.match(/\s+|[^\s]+/g) ?? [];
}

/**
 * A word-level comparison of two texts. Runs of the same kind are merged, and whitespace is kept, so
 * `before` is the "same" and "del" parts joined, and `after` is the "same" and "ins" parts joined.
 */
export function diffWords(before: string, after: string): Array<DiffPart> {
  const a = tokenize(before);
  const b = tokenize(after);

  // Most edits are a few words in a long field, so peel off what the two share at each end first.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start++;
  }

  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const parts: Array<DiffPart> = [];
  push(parts, "same", a.slice(0, start).join(""));
  for (const part of diffMiddle(a.slice(start, endA), b.slice(start, endB))) {
    push(parts, part.type, part.text);
  }
  push(parts, "same", a.slice(endA).join(""));

  return parts;
}

/** Longest-common-subsequence diff of the part that differs. Fine for a field's worth of words. */
function diffMiddle(a: ReadonlyArray<string>, b: ReadonlyArray<string>): Array<DiffPart> {
  const lengths: Array<Array<number>> = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const parts: Array<DiffPart> = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(parts, "same", a[i]);
      i++;
      j++;
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      push(parts, "del", a[i++]);
    } else {
      push(parts, "ins", b[j++]);
    }
  }

  while (i < a.length) {
    push(parts, "del", a[i++]);
  }
  while (j < b.length) {
    push(parts, "ins", b[j++]);
  }

  return parts;
}

function push(parts: Array<DiffPart>, type: DiffPart["type"], text: string) {
  if (!text) {
    return;
  }

  const last = parts[parts.length - 1];
  if (last && last.type === type) {
    last.text += text;
  } else {
    parts.push({ type, text });
  }
}

/** The text that was there before: every part except additions. */
export function beforeParts(parts: ReadonlyArray<DiffPart>): Array<DiffPart> {
  return parts.filter((part) => part.type !== "ins");
}

/** The text as it is after: every part except deletions. */
export function afterParts(parts: ReadonlyArray<DiffPart>): Array<DiffPart> {
  return parts.filter((part) => part.type !== "del");
}

/**
 * Shortens long unchanged stretches to `contextWords` words either side of a change, replacing the rest
 * with an ellipsis, so a long field shows only what changed and what surrounds it.
 */
export function trimContext(parts: ReadonlyArray<DiffPart>, contextWords = 6): Array<DiffPart> {
  // Nothing changed: there is no change to show context around.
  if (parts.every((part) => part.type === "same")) {
    return [...parts];
  }

  return parts.map((part, index) => {
    if (part.type !== "same") {
      return part;
    }

    const words = tokenize(part.text);
    const isFirst = index === 0;
    const isLast = index === parts.length - 1;

    // Words (not whitespace) are every other token; keep contextWords of them next to a change.
    const keepFromStart = isFirst ? 0 : contextWords * 2;
    const keepFromEnd = isLast ? 0 : contextWords * 2;
    if (words.length <= keepFromStart + keepFromEnd + 2) {
      return part;
    }

    const head = isFirst ? "" : words.slice(0, keepFromStart).join("");
    const tail = isLast ? "" : words.slice(words.length - keepFromEnd).join("");
    return { type: "same", text: `${isFirst ? "" : head}…${isLast ? "" : tail}` };
  });
}
