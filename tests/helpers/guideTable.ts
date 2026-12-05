import { readFileSync } from 'node:fs';

/**
 * Reads the first Markdown table after a heading in a guide, so a test can recompute every cell with the engine
 * (CLAUDE.md section 11: worked figures come from our own engine). Returns the body rows as cell strings.
 */
export function guideTable(guide: string, heading: string): string[][] {
  const text = readFileSync(new URL(`../../src/content/guides/${guide}.md`, import.meta.url), 'utf8');
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) throw new Error(`Heading not found in ${guide}: ${heading}`);
  const table: string[][] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim().startsWith('|')) {
      table.push(
        line
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((cell) => cell.trim()),
      );
    } else if (table.length > 0) {
      break;
    }
  }
  if (table.length < 3) throw new Error(`No table under ${heading} in ${guide}`);
  // Drop the header row and the --- separator row.
  return table.slice(2);
}

/** "$1,244.25" or "£2,000" → 1244.25 / 2000. */
export const amount = (cell: string): number => Number(cell.replace(/[^0-9.]/g, ''));
