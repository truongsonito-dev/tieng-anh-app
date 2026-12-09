const NUM: Record<string, string> = {
  "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five",
  "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten", "15": "fifteen", "20": "twenty",
};

export function norm(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\blet's\b/g, "let us")
    .replace(/\bi'd\b/g, "i would")
    .replace(/\bit's\b/g, "it is")
    .replace(/\bi'm\b/g, "i am")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NUM[w] ?? w);
}

export type Graded = { pct: number; words: { w: string; ok: boolean | null }[] };

/** So từng chữ của câu mẫu với câu người học nói / gõ. */
export function grade(target: string, said: string): Graded {
  const pool = norm(said);
  let ok = 0;
  let tot = 0;
  const words = target.split(/\s+/).map((w) => {
    const k = norm(w);
    if (!k.length) return { w, ok: null };
    tot++;
    const i = pool.indexOf(k[0]);
    if (i >= 0) {
      pool.splice(i, 1);
      ok++;
      return { w, ok: true };
    }
    return { w, ok: false };
  });
  return { pct: tot ? Math.round((ok / tot) * 100) : 0, words };
}

export const verdict = (p: number) =>
  p >= 90 ? "Rất tốt!" : p >= 70 ? "Khá ổn, sửa mấy chữ gạch đỏ." : "Nghe lại rồi thử lần nữa nhé.";
