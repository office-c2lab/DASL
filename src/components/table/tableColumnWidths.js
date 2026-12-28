const MIN_WIDTH = 72;
const MAX_WIDTH = 400;
const MAX_ROW_SAMPLES = 200;
const MAX_CELL_SAMPLES = 10000;

// Off-screen cells are never laid out, so widths are estimated from the text.
export function estimateTextWidth(text, fontSize) {
  let units = 0;
  for (const character of text) {
    if (units * fontSize > MAX_WIDTH) break;
    units += character.codePointAt(0) >= 0x1100 ? 1 : 0.64;
  }
  return units * fontSize;
}

export function getTableColumnWidths({
  headers,
  rows,
  getCellText,
  fontSize,
  padding = 24,
  minWidth = MIN_WIDTH,
  maxWidth = MAX_WIDTH,
}) {
  const samples = Math.min(
    rows.length,
    MAX_ROW_SAMPLES,
    Math.max(20, Math.floor(MAX_CELL_SAMPLES / Math.max(1, headers.length)))
  );
  // Spread the samples so long values in later rows are considered as well.
  const sampled = Array.from({ length: samples }, (_, index) =>
    samples === 1 ? rows[0] : rows[Math.round((index * (rows.length - 1)) / (samples - 1))]
  );
  return headers.map((header, column) => {
    let width = estimateTextWidth(header, 13);
    for (const row of sampled)
      width = Math.max(width, estimateTextWidth(getCellText(row, column), fontSize));
    return Math.min(maxWidth, Math.max(minWidth, Math.ceil(width) + padding));
  });
}
