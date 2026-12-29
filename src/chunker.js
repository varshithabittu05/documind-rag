// Split a document into overlapping chunks so retrieval can return
// focused passages instead of whole files. Overlap prevents an answer
// that straddles a chunk boundary from being lost.
export function chunkText(text, { chunkSize = 600, overlap = 120 } = {}) {
  if (overlap >= chunkSize) throw new Error('overlap must be smaller than chunkSize');
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);
    if (end < clean.length) {
      // Prefer breaking at a paragraph or sentence boundary near the limit.
      const window = clean.slice(start, end);
      const breakAt = Math.max(window.lastIndexOf('\n\n'), window.lastIndexOf('. '));
      if (breakAt > chunkSize * 0.5) end = start + breakAt + 1;
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}
