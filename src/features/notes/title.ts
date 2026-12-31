/** Notes may be saved without a title. */
export function displayTitle(title: string): string {
  return title.trim() || "Ohne Titel";
}
