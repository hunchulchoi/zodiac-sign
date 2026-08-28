function graphemes(value: string) {
  return Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(value), (item) => item.segment);
}

function takeColumns(value: string, columns: number) {
  return graphemes(value).slice(0, columns).join("");
}

/** Wrap Korean copy by grapheme cluster while keeping word boundaries where possible. */
export function wrapKorean(text: string, maxColumns: number, maxLines: number): string[] {
  if (maxColumns < 1 || maxLines < 1 || !text.trim()) return [];

  const words = text.trim().split(/\s+/u);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    // Keep a column of breathing room when joining Korean words; a word that
    // exactly fills the line still fits when it stands alone.
    if (graphemes(candidate).length < maxColumns || (!line && graphemes(candidate).length <= maxColumns)) {
      line = candidate;
      continue;
    }

    if (line) lines.push(line);
    let rest = word;
    while (graphemes(rest).length > maxColumns) {
      lines.push(takeColumns(rest, maxColumns));
      rest = graphemes(rest).slice(maxColumns).join("");
    }
    line = rest;
  }
  if (line) lines.push(line);

  if (lines.length <= maxLines) return lines;
  const visible = lines.slice(0, maxLines);
  visible[maxLines - 1] = `${takeColumns(visible[maxLines - 1], Math.max(0, maxColumns - 1))}…`;
  return visible;
}
