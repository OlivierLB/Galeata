export interface ConflictBlock {
  start: number;
  end: number;
  destination: string;
  source: string;
}

/** Preserve offsets and line endings, including diff3/zdiff3 and custom marker widths. */
export function conflictBlocks(text: string): ConflictBlock[] {
  const lines = [...text.matchAll(/[^\n]*\n|[^\n]+$/g)];
  const blocks: ConflictBlock[] = [];
  let start: number | undefined;
  let body = 0;
  let base: number | undefined;
  let separator: number | undefined;
  let sourceStart = 0;
  let width = 7;
  for (const line of lines) {
    const value = line[0].replace(/\r?\n$/, '');
    const opening = /^(<{7,})(?: |$)/.exec(value);
    if (opening) {
      start = line.index;
      body = line.index + line[0].length;
      base = separator = undefined;
      width = opening[1].length;
    } else if (start !== undefined) {
      if (value.startsWith('|'.repeat(width)) && separator === undefined) base = line.index;
      else if (value === '='.repeat(width)) { separator = line.index; sourceStart = line.index + line[0].length; }
      else if (value.startsWith('>'.repeat(width)) && separator !== undefined) {
        blocks.push({ start, end: line.index + line[0].length,
          destination: text.slice(body, base ?? separator),
          source: text.slice(sourceStart, line.index) });
        start = undefined;
      }
    }
  }
  return blocks;
}

export function resolveBlock(text: string, block: ConflictBlock, choice: 'destination' | 'source' | 'both'): string {
  return text.slice(0, block.start) + (choice === 'both' ? block.destination + block.source : block[choice]) + text.slice(block.end);
}

export function hasConflictMarkers(text: string): boolean {
  return /^(?:<{7,}|={7,}|>{7,})/m.test(text);
}
