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

/**
 * The most cells the exact comparison may use (it needs one per pair of tokens). Beyond this, which takes a very long
 * field with changes far apart, the matrix would use a lot of memory and freeze the page, so a cheaper comparison
 * that finds the same edits in the usual case is used instead.
 */
const maxMatrixCells = 1_000_000;

/** How far ahead, in tokens, the cheaper comparison looks for the two texts to meet up again after a change. */
const resyncWindow = 200;

/** How many tokens in a row must agree before the two texts are taken to have met up again. */
const resyncRun = 6;

/** Compares the part that differs: exactly when it is small enough, and with the cheaper comparison when not. */
function diffMiddle(a: ReadonlyArray<string>, b: ReadonlyArray<string>): Array<DiffPart> {
  return (a.length + 1) * (b.length + 1) > maxMatrixCells ? diffByResync(a, b) : diffExact(a, b);
}

/**
 * Walks both texts together, and at a difference looks a short way ahead for where they agree again. That finds
 * a handful of edits in a long field quickly and in little memory. A change it can't find the end of is shown
 * as the rest of the text removed and the rest added, which is coarse but always correct.
 */
function diffByResync(a: ReadonlyArray<string>, b: ReadonlyArray<string>): Array<DiffPart> {
  const parts: Array<DiffPart> = [];
  let i = 0;
  let j = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(parts, "same", a[i++]);
      j++;
      continue;
    }

    const meet = findResync(a, b, i, j);
    if (!meet) {
      break;
    }

    push(parts, "del", a.slice(i, meet.i).join(""));
    push(parts, "ins", b.slice(j, meet.j).join(""));
    i = meet.i;
    j = meet.j;
  }

  push(parts, "del", a.slice(i).join(""));
  push(parts, "ins", b.slice(j).join(""));
  return parts;
}

/** The nearest place after (i, j) where the two texts agree for `resyncRun` tokens, nearest in total tokens skipped. */
function findResync(a: ReadonlyArray<string>, b: ReadonlyArray<string>, i: number, j: number): { i: number; j: number } | undefined {
  for (let skipped = 1; skipped <= resyncWindow; skipped++) {
    for (let fromA = 0; fromA <= skipped; fromA++) {
      const nextI = i + fromA;
      const nextJ = j + skipped - fromA;
      if (nextI >= a.length || nextJ >= b.length) {
        continue;
      }

      let run = 0;
      while (run < resyncRun && nextI + run < a.length && nextJ + run < b.length && a[nextI + run] === b[nextJ + run]) {
        run++;
      }

      if (run === resyncRun || (nextI + run === a.length && nextJ + run === b.length && run > 0)) {
        return { i: nextI, j: nextJ };
      }
    }
  }

  return undefined;
}

/** Longest-common-subsequence diff of the part that differs. Exact, and fine for a field's worth of words. */
function diffExact(a: ReadonlyArray<string>, b: ReadonlyArray<string>): Array<DiffPart> {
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
