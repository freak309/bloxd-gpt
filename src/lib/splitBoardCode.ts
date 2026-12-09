export const BOARD_HEADER = "press to code";

/** Split a script into board-sized chunks. Lines are kept whole unless one line alone exceeds the limit. */
export function splitBoardCode(code: string, maxChars: number): string[] {
  const limit = Math.max(50, Math.floor(maxChars));
  const body = code.replace(/\r\n/g, "\n").trim();
  if (!body) return [];
  const lines = [BOARD_HEADER, ...body.split("\n")];
  const chunks: string[] = [];
  let cur = "";
  const push = () => {
    if (cur) chunks.push(cur);
    cur = "";
  };
  for (const line of lines) {
    const pieces: string[] = [];
    for (let i = 0; i < line.length || i === 0; i += limit) pieces.push(line.slice(i, i + limit));
    for (const p of pieces) {
      const next = cur ? `${cur}\n${p}` : p;
      if (next.length > limit) {
        push();
        cur = p;
      } else cur = next;
    }
  }
  push();
  return chunks;
}
