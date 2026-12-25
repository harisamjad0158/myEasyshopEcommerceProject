/** Human label for a min/max price filter taken from the URL ("" when none). */
export function priceFilterLabel(min: string | null, max: string | null): string {
  if (min && max) return "$" + min + " to $" + max;
  if (min) return "$" + min + " & above";
  if (max) return "under $" + max;
  return "";
}
