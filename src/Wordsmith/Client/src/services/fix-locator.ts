/**
 * Applies spelling/grammar fixes to a page's real content.
 *
 * A scan reports each issue against a field's *path* (see `parsePropertyPath`), the flagged text, and
 * which occurrence of that text it is. Its offset is a position in a plain-text rendering of the field
 * that can't be mapped back onto the stored markup, so we don't use it: we walk the same path through the
 * document's current values, find the Nth occurrence of the flagged text in the field's text, and replace
 * it. This works on whatever the page contains *now*, so a report that's a bit out of date still applies
 * if the text is still there, and refuses cleanly if it isn't.
 *
 * Nothing here talks to the network or the DOM of the page: it takes the values from Umbraco's document API
 * and returns new values, so it can be tested on its own.
 */

/** One entry of a document's `values`, as the Management API returns it. */
export interface DocumentValue {
  alias: string;
  culture?: string | null;
  segment?: string | null;
  value?: unknown;
  editorAlias?: string;
}

/** A fix the user has chosen to apply. */
export interface FixRequest {
  /** The results-table row it came from, so results can be matched back to it. */
  id: string;
  /** The issue's `propertyAlias`: the field's path, e.g. `bodyText` or `blocks > block[0] > heading`. */
  propertyPath: string;
  originalText: string;
  suggestion: string;
  /** Which occurrence of `originalText` this is (0 = first). Missing in reports saved before it was recorded. */
  occurrenceIndex?: number | null;
}

export type FixFailureReason =
  | "field-not-found"
  | "text-not-found"
  | "ambiguous"
  | "spans-formatting"
  | "overlap";

export interface FixFailure {
  id: string;
  reason: FixFailureReason;
  /** A sentence a person can act on. */
  message: string;
}

/** What changed in one field, as readable text for a before/after view. */
export interface FieldChange {
  propertyPath: string;
  before: string;
  after: string;
  fixIds: Array<string>;
}

/** The occurrence number an issue should use from now on, now that fixes have changed its field. */
export interface RebasedOccurrence {
  id: string;
  /** Null when it can't be worked out, for example because the fix changed the very text the issue is about. */
  occurrenceIndex: number | null;
}

export interface ApplyFixesResult {
  /** A copy of the input values with the fixes applied. The input is never changed. */
  values: Array<DocumentValue>;
  changes: Array<FieldChange>;
  applied: Array<string>;
  failed: Array<FixFailure>;
  /** For issues that are still to be fixed, in fields that were changed: their occurrence number in the new text. */
  rebased: Array<RebasedOccurrence>;
}

const pathSeparator = " > ";
const blockStep = /^block\[(\d+)\]$/;

// Between one piece of text and the next (e.g. either side of a <b> tag) so that a search can't match
// across them, just as the scan's plain-text rendering has a space there.
const segmentSeparator = "\u0000";

export interface ParsedPath {
  alias: string;
  /** Each step goes into the block at `blockIndex` (an index into `contentData`) and then to its property `alias`. */
  steps: Array<{ blockIndex: number; alias: string }>;
}

/** Parses `bodyText` or `blocks > block[0] > heading > block[1] > caption`. Undefined if it isn't that shape. */
export function parsePropertyPath(path: string): ParsedPath | undefined {
  const parts = path.split(pathSeparator);
  if (!parts[0] || parts.length % 2 === 0) {
    return undefined;
  }

  const steps: ParsedPath["steps"] = [];
  for (let index = 1; index < parts.length; index += 2) {
    const match = blockStep.exec(parts[index]);
    const alias = parts[index + 1];
    if (!match || !alias) {
      return undefined;
    }

    steps.push({ blockIndex: Number(match[1]), alias });
  }

  return { alias: parts[0], steps };
}

/** "bodyText > block[1] > heading" as "bodyText, block 2, heading", for showing to people. */
export function describePropertyPath(path: string): string {
  return path
    .split(pathSeparator)
    .map((part) => {
      const match = blockStep.exec(part);
      return match ? `block ${Number(match[1]) + 1}` : part;
    })
    .join(", ");
}

/** Every position `needle` starts at in `text`, counting occurrences that overlap (as the scan does). */
export function findOccurrences(text: string, needle: string): Array<number> {
  const found: Array<number> = [];
  if (!needle) {
    return found;
  }

  for (let index = text.indexOf(needle); index >= 0; index = text.indexOf(needle, index + 1)) {
    found.push(index);
  }

  return found;
}

/**
 * Applies `fixes` to the invariant values of a document. Fixes that can't be applied safely are returned in
 * `failed` with the reason, and everything else is left exactly as it was.
 *
 * `others` are issues that are not being fixed now but may be later. Fixing text changes how many times it
 * appears before them, so for each one in a field that changed, `rebased` says which occurrence it is now.
 */
export function applyFixesToValues(
  values: ReadonlyArray<DocumentValue>,
  fixes: ReadonlyArray<FixRequest>,
  others: ReadonlyArray<FixRequest> = [],
): ApplyFixesResult {
  const copy = JSON.parse(JSON.stringify(values)) as Array<DocumentValue>;
  const result: ApplyFixesResult = { values: copy, changes: [], applied: [], failed: [], rebased: [] };

  const byField = new Map<string, Array<FixRequest>>();
  for (const fix of fixes) {
    byField.set(fix.propertyPath, [...(byField.get(fix.propertyPath) ?? []), fix]);
  }

  for (const [path, fieldFixes] of byField) {
    const target = openField(copy, path);
    if (!target) {
      for (const fix of fieldFixes) {
        result.failed.push(fail(fix, "field-not-found"));
      }
      continue;
    }

    const outcome = applyToField(
      target.field,
      fieldFixes,
      others.filter((other) => other.propertyPath === path),
    );
    result.applied.push(...outcome.applied);
    result.failed.push(...outcome.failed);
    result.rebased.push(...outcome.rebased);

    if (outcome.newText !== undefined) {
      target.write(outcome.newText);
      result.changes.push({
        propertyPath: path,
        before: displayText(target.field.segments),
        after: displayText(outcome.newSegments),
        fixIds: outcome.applied,
      });
    }
  }

  return result;
}

/**
 * The top-level properties the fixes changed, each with its new value, ready to set on an editor that is
 * already open. (A fix inside a block changes the top-level property that holds the block.)
 */
export function changedValues(result: ApplyFixesResult): Array<{ alias: string; value: unknown }> {
  const aliases = new Set(result.changes.map((change) => change.propertyPath.split(pathSeparator)[0]));

  return [...aliases].flatMap((alias) => {
    const entry = result.values.find((value) => value.alias === alias && isInvariant(value));
    return entry ? [{ alias, value: entry.value }] : [];
  });
}

// ---------------------------------------------------------------------------------------------------
// Walking a path to a field

interface Holder {
  get(): unknown;
  set(value: unknown): void;
}

interface OpenedField {
  field: FieldText;
  /** Stores the field's new text in the (copied) values, re-saving any JSON-in-a-string containers on the way. */
  write(newText: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInvariant(entry: { culture?: string | null; segment?: string | null }): boolean {
  return !entry.culture && !entry.segment;
}

function holderOf(entry: { value?: unknown }): Holder {
  return {
    get: () => entry.value,
    set: (value) => {
      entry.value = value;
    },
  };
}

/** A value that holds structure: an object, or Umbraco's habit of keeping a nested one as a JSON string. */
function openContainer(holder: Holder): { object: Record<string, unknown>; save: () => void } | undefined {
  const raw = holder.get();

  if (typeof raw === "string") {
    if (!raw.trimStart().startsWith("{")) {
      return undefined;
    }

    try {
      const parsed: unknown = JSON.parse(raw);
      return isRecord(parsed) ? { object: parsed, save: () => holder.set(JSON.stringify(parsed)) } : undefined;
    } catch {
      return undefined;
    }
  }

  return isRecord(raw) ? { object: raw, save: () => undefined } : undefined;
}

function blocksOf(container: Record<string, unknown>): Array<unknown> | undefined {
  if (Array.isArray(container.contentData)) {
    return container.contentData;
  }

  // A rich text value keeps its blocks one level down.
  const blocks = container.blocks;
  return isRecord(blocks) && Array.isArray(blocks.contentData) ? blocks.contentData : undefined;
}

function findInvariantValue(list: unknown, alias: string): { value?: unknown } | undefined {
  if (!Array.isArray(list)) {
    return undefined;
  }

  return list.find(
    (entry): entry is { alias: string; value?: unknown } =>
      isRecord(entry) && entry.alias === alias && isInvariant(entry as { culture?: string | null; segment?: string | null }),
  );
}

function openField(values: Array<DocumentValue>, path: string): OpenedField | undefined {
  const parsed = parsePropertyPath(path);
  const top = parsed ? findInvariantValue(values, parsed.alias) : undefined;
  if (!parsed || !top) {
    return undefined;
  }

  let holder = holderOf(top);
  const saves: Array<() => void> = [];

  for (const step of parsed.steps) {
    const container = openContainer(holder);
    const block = container ? blocksOf(container.object)?.[step.blockIndex] : undefined;
    const entry = isRecord(block) ? findInvariantValue(block.values, step.alias) : undefined;
    if (!container || !entry) {
      return undefined;
    }

    saves.push(container.save);
    holder = holderOf(entry);
  }

  const text = openText(holder);
  if (!text) {
    return undefined;
  }

  return {
    field: text.field,
    write: (newText) => {
      text.set(newText);
      // Innermost first: a nested JSON string has to be written into its parent before the parent is.
      for (const save of [...saves, text.save].reverse()) {
        save();
      }
    },
  };
}

function looksLikeHtml(text: string): boolean {
  return /<[a-z][^>]*>/i.test(text);
}

/** The text a field holds: a plain string, HTML, or a rich text `{markup, blocks}` envelope (object or JSON string). */
function openText(holder: Holder): { field: FieldText; set: (text: string) => void; save: () => void } | undefined {
  const raw = holder.get();

  const container = openContainer(holder);
  if (container && typeof container.object.markup === "string") {
    return {
      field: markupField(container.object.markup),
      set: (text) => {
        container.object.markup = text;
      },
      save: container.save,
    };
  }

  if (typeof raw !== "string") {
    return undefined;
  }

  return {
    field: looksLikeHtml(raw) ? markupField(raw) : plainField(raw),
    set: (text) => holder.set(text),
    save: () => undefined,
  };
}

// ---------------------------------------------------------------------------------------------------
// Fields as pieces of text

/**
 * A field's text as separate pieces: one for a plain string, one per text node for markup. A match has to
 * sit inside a single piece, so a flagged word is never stitched together across formatting.
 */
interface FieldText {
  segments: Array<string>;
  /** The field's full new value once its pieces have been replaced. */
  write(newSegments: Array<string>): string;
}

function plainField(text: string): FieldText {
  return { segments: [text], write: (segments) => segments[0] };
}

function markupField(markup: string): FieldText {
  // A template holds the markup as a fragment, exactly as written. Parsing it as a whole page instead would
  // move a leading <style>, <script> or <meta> out of the body, and saving would silently drop it.
  const template = document.createElement("template");
  template.innerHTML = markup;

  const nodes: Array<Text> = [];
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    // The scan ignores the contents of <script> and <style>, so a position count must too.
    if (!(node.parentElement?.closest("script, style"))) {
      nodes.push(node as Text);
    }
  }

  return {
    segments: nodes.map((node) => node.data),
    write: (segments) => {
      nodes.forEach((node, index) => {
        node.data = segments[index];
      });
      return template.innerHTML;
    },
  };
}

/**
 * A piece of text as the scan sees it: every run of whitespace (a double space, a line break, a non-breaking
 * space) is one space. The scan counts "the Nth occurrence" in text like this, so we have to as well, and
 * `starts`/`ends` say where each character of it sits in the stored text, so a match can be mapped back.
 */
interface CollapsedText {
  text: string;
  /** For each character of `text`, where it starts in the stored text. */
  starts: Array<number>;
  /** For each character of `text`, where it ends in the stored text (a space covers its whole run). */
  ends: Array<number>;
}

function collapseWhitespace(raw: string): CollapsedText {
  const collapsed: CollapsedText = { text: "", starts: [], ends: [] };

  for (let index = 0; index < raw.length; ) {
    let end = index + 1;
    if (/\s/.test(raw[index])) {
      while (end < raw.length && /\s/.test(raw[end])) {
        end++;
      }
    }

    collapsed.text += /\s/.test(raw[index]) ? " " : raw[index];
    collapsed.starts.push(index);
    collapsed.ends.push(end);
    index = end;
  }

  return collapsed;
}

/** The segments joined as one readable line, for a before/after view. */
function displayText(segments: ReadonlyArray<string>): string {
  return segments.join(" ").replace(/\s+/g, " ").trim();
}

interface PlannedEdit {
  fix: FixRequest;
  segment: number;
  start: number;
  length: number;
  /** Where the flagged text is in the collapsed, joined text of the whole field, and how long it is there. */
  joinedStart: number;
  joinedLength: number;
}

function applyToField(
  field: FieldText,
  fixes: ReadonlyArray<FixRequest>,
  others: ReadonlyArray<FixRequest>,
): {
  newText?: string;
  newSegments: Array<string>;
  applied: Array<string>;
  failed: Array<FixFailure>;
  rebased: Array<RebasedOccurrence>;
} {
  const failed: Array<FixFailure> = [];
  const collapsed = field.segments.map(collapseWhitespace);
  const searchable = collapsed.map((piece) => piece.text);
  const joined = searchable.join(segmentSeparator);
  const starts = segmentStarts(searchable);

  const planned: Array<PlannedEdit> = [];
  for (const fix of fixes) {
    const needle = collapseWhitespace(fix.originalText).text;
    const positions = findOccurrences(joined, needle);

    let position: number | undefined;
    if (fix.occurrenceIndex === undefined || fix.occurrenceIndex === null) {
      // An older report doesn't say which occurrence: only safe if there's just the one.
      if (positions.length === 1) {
        position = positions[0];
      } else if (positions.length > 1) {
        failed.push(fail(fix, "ambiguous"));
        continue;
      }
    } else {
      position = positions[fix.occurrenceIndex];
    }

    if (position === undefined) {
      // No such occurrence. If the text isn't anywhere as a whole, is it there but split across formatting
      // (bold, a link, ...)? If it is there, just not as many times as the report expects, it has been edited.
      const splitAcrossFormatting = positions.length === 0 && findOccurrences(searchable.join(""), needle).length > 0;
      failed.push(fail(fix, splitAcrossFormatting ? "spans-formatting" : "text-not-found"));
      continue;
    }

    // Positions so far are in the collapsed text. Edits are made in the stored text, so map back to it.
    const segment = segmentAt(starts, position);
    const inSegment = position - starts[segment];
    const start = collapsed[segment].starts[inSegment];
    const end = collapsed[segment].ends[inSegment + needle.length - 1];
    planned.push({ fix, segment, start, length: end - start, joinedStart: position, joinedLength: needle.length });
  }

  // Two fixes can't change the same characters: keep the earlier one.
  planned.sort((a, b) => a.segment - b.segment || a.start - b.start);
  const kept: Array<PlannedEdit> = [];
  for (const edit of planned) {
    const previous = kept[kept.length - 1];
    if (previous && previous.segment === edit.segment && edit.start < previous.start + previous.length) {
      failed.push(fail(edit.fix, "overlap"));
    } else {
      kept.push(edit);
    }
  }

  if (kept.length === 0) {
    return { newSegments: field.segments, applied: [], failed, rebased: [] };
  }

  // Replace from the end of each piece backwards, so earlier positions stay valid.
  const newSegments = [...field.segments];
  for (const edit of [...kept].reverse()) {
    const text = newSegments[edit.segment];
    newSegments[edit.segment] = text.slice(0, edit.start) + edit.fix.suggestion + text.slice(edit.start + edit.length);
  }

  const keptIds = new Set(kept.map((edit) => edit.fix.id));
  const stillToFix = [...fixes.filter((fix) => !keptIds.has(fix.id)), ...others];

  return {
    newText: field.write(newSegments),
    newSegments,
    applied: kept.map((edit) => edit.fix.id),
    failed,
    rebased: rebaseOccurrences(joined, kept, stillToFix),
  };
}

/**
 * Works out where each issue that is still to be fixed falls once the `edits` have been made, and so which
 * occurrence of its text it is in the new field text. Everything is in the collapsed, joined text, which is
 * how the scan counts occurrences.
 */
function rebaseOccurrences(
  joined: string,
  edits: ReadonlyArray<PlannedEdit>,
  stillToFix: ReadonlyArray<FixRequest>,
): Array<RebasedOccurrence> {
  // The field's text after the edits, built from the end so the positions in front stay valid.
  let newJoined = joined;
  for (const edit of [...edits].reverse()) {
    newJoined =
      newJoined.slice(0, edit.joinedStart) +
      collapseWhitespace(edit.fix.suggestion).text +
      newJoined.slice(edit.joinedStart + edit.joinedLength);
  }

  return stillToFix.map((fix) => {
    const needle = collapseWhitespace(fix.originalText).text;
    const before = findOccurrences(joined, needle);
    const position = fix.occurrenceIndex === undefined || fix.occurrenceIndex === null
      ? before.length === 1
        ? before[0]
        : undefined
      : before[fix.occurrenceIndex];

    if (position === undefined) {
      return { id: fix.id, occurrenceIndex: null };
    }

    // Changed by one of the edits: it isn't the same text any more.
    if (edits.some((edit) => edit.joinedStart < position + needle.length && position < edit.joinedStart + edit.joinedLength)) {
      return { id: fix.id, occurrenceIndex: null };
    }

    const moved = edits
      .filter((edit) => edit.joinedStart + edit.joinedLength <= position)
      .reduce((sum, edit) => sum + collapseWhitespace(edit.fix.suggestion).text.length - edit.joinedLength, 0);
    const index = findOccurrences(newJoined, needle).indexOf(position + moved);

    return { id: fix.id, occurrenceIndex: index >= 0 ? index : null };
  });
}

function segmentStarts(segments: ReadonlyArray<string>): Array<number> {
  const starts: Array<number> = [];
  let position = 0;
  for (const segment of segments) {
    starts.push(position);
    position += segment.length + segmentSeparator.length;
  }

  return starts;
}

function segmentAt(starts: ReadonlyArray<number>, position: number): number {
  let index = 0;
  while (index + 1 < starts.length && starts[index + 1] <= position) {
    index++;
  }

  return index;
}

const failureMessages: Record<FixFailureReason, (fix: FixRequest) => string> = {
  "field-not-found": (fix) => `The field "${describePropertyPath(fix.propertyPath)}" wasn't found on this page any more.`,
  "text-not-found": (fix) => `"${fix.originalText}" is no longer in this field - it may have been edited since the scan.`,
  ambiguous: (fix) =>
    `"${fix.originalText}" appears more than once in this field and this report doesn't say which one. Run a new scan to apply this fix.`,
  "spans-formatting": (fix) => `"${fix.originalText}" runs across formatting (bold, a link, ...) in the editor, so it needs editing by hand.`,
  overlap: () => "Another fix changes the same text.",
};

function fail(fix: FixRequest, reason: FixFailureReason): FixFailure {
  return { id: fix.id, reason, message: failureMessages[reason](fix) };
}
