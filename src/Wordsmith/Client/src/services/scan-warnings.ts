export interface WarningTarget {
  page: string;
  field: string;
}

/** Warnings that say the same thing, shown once with where it happened. */
export interface WarningGroup {
  kind: "grammar" | "spelling" | "other";
  message: string;
  targets: Array<WarningTarget>;
  fieldCount: number;
  pageCount: number;
}

// "Skipped grammar check for About Us (1057)/blocks > block[0] > richBody: the reason"
const skipped = /^Skipped (grammar|spell) check for (.*) \((\d+)\)\/(.*?): (.*)$/s;

/**
 * A scan reports one warning per skipped check, so a provider that is down gives the same long message for every
 * field. This puts the ones that failed for the same reason together.
 */
export function groupWarnings(warnings: ReadonlyArray<string>): Array<WarningGroup> {
  const groups = new Map<string, WarningGroup>();
  const pages = new Map<string, Set<string>>();

  for (const warning of warnings) {
    const match = skipped.exec(warning);
    if (!match) {
      const key = `other|${warning}`;
      if (!groups.has(key)) {
        groups.set(key, { kind: "other", message: warning, targets: [], fieldCount: 0, pageCount: 0 });
      }
      continue;
    }

    const [, check, page, id, field, message] = match;
    const kind = check === "grammar" ? "grammar" : "spelling";
    const key = `${kind}|${message}`;

    const group = groups.get(key) ?? { kind, message, targets: [], fieldCount: 0, pageCount: 0 };
    group.targets.push({ page, field });
    group.fieldCount++;
    groups.set(key, group);

    const seen = pages.get(key) ?? new Set<string>();
    seen.add(`${page}|${id}`);
    pages.set(key, seen);
    group.pageCount = seen.size;
  }

  return [...groups.values()];
}
