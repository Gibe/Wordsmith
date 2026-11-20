const marker = "/section/wordsmith";

/** The section's own address, whatever the backoffice is mounted under: everything up to and including "/section/wordsmith". */
export function wordsmithSectionPath(pathname: string): string {
  const index = pathname.indexOf(marker);
  return index < 0 ? marker : pathname.slice(0, index + marker.length);
}
