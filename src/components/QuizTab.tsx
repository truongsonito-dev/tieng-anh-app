"use client";

import { useState } from "react";
import { COLLOC_IDS, COLLOCS, WORDS, type Word } from "@/lib/data";
import type { Progress } from "@/lib/progress";
import { say } from "@/lib/speech";
import { Speaker } from "./icons";

/* ---------- Tạo câu hỏi ---------- */

type QType = "en2vi" | "vi2en" | "listen" | "type" | "cloze";
type Q = { type: QType; w: Word; options: string[]; answer: string; prompt: string };

const QTYPE_LABEL: Record<QType, string> = {
  en2vi: "Chọn nghĩa đúng",
  vi2en: "Chọn từ tiếng Anh đúng",
  listen: "Nghe rồi chọn từ",
  type: "Gõ từ tiếng Anh",
  cloze: "Điền vào chỗ trống",
};

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const norm = (s: string) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();

function makeQuestion(w: Word, all: Word[]): Q {
  const others = shuffle(all.filter((x) => x.id !== w.id));
  const pick = (f: (x: Word) => string) => shuffle([f(w), ...others.slice(0, 3).map(f)]);
  const canCloze = w.ex.toLowerCase().includes(w.en.toLowerCase());
  const types: QType[] = ["en2vi", "vi2en", "listen", "type", ...(canCloze ? (["cloze", "cloze"] as QType[]) : [])];
  const type = types[Math.floor(Math.random() * types.length)];
  switch (type) {
    case "en2vi":
      return { type, w, prompt: w.en, options: pick((x) => x.vi), answer: w.vi };
    case "vi2en":
      return { type, w, prompt: w.vi, options: pick((x) => x.en), answer: w.en };
    case "listen":
      return { type, w, prompt: "", options: pick((x) => x.en), answer: w.en };
    case "type":
      return { type, w, prompt: w.vi, options: [], answer: w.en };
    case "cloze": {
      const i = w.ex.toLowerCase().indexOf(w.en.toLowerCase());
      const blanked = w.ex.slice(0, i) + "_____" + w.ex.slice(i + w.en.length);
      return { type, w, prompt: blanked, options: pick((x) => x.en), answer: w.en };
    }
  }
}

/* ---------- Giao diện ---------- */

type Src = "studied" | "all";
type Deck = "word" | "colloc" | "mine" | "both";
type Ans = { q: Q; given: string; ok: boolean };

const N = 10;

export default function QuizTab({ p, setBox, slow }: { p: Progress; setBox: (id: string, ok: boolean) => void; slow: boolean }) {
  const [src, setSrc] = useState<Src>("studied");
  const [deck, setDeck] = useState<Deck>("both");
  const [qs, setQs] = useState<Q[] | null>(null);
  const [k, setK] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [answers, setAnswers] = useState<Ans[]>([]);

  const mine = p.mine ?? [];
  const deckWords = deck === "word" ? WORDS : deck === "colloc" ? COLLOCS : deck === "mine" ? mine : [...WORDS, ...COLLOCS, ...mine];
  const studied = deckWords.filter((w) => p.box[w.id]);
  const pool = src === "studied" ? studied : deckWords;

  const startQuiz = () => {
    const chosen = shuffle(pool).slice(0, N);
    // Câu hỏi về từ đơn lấy đáp án nhiễu từ từ đơn, cụm từ lấy từ cụm từ
    const list = chosen.map((w) => makeQuestion(w, COLLOC_IDS.has(w.id) ? COLLOCS : mine.some((m) => m.id === w.id) && mine.length >= 4 ? mine : WORDS));
    setQs(list);
    if (list[0]?.type === "listen") say(list[0].w.en, slow);
    setK(0);
    setGiven(null);
    setTyped("");
    setAnswers([]);
  };

  /* --- Màn hình chọn bài --- */
  if (!qs) {
    const chip = (on: boolean) => `btn btn-sm ${on ? "btn-on" : ""}`;
    return (
      <section>
        <div className="card">
          <h2 className="text-3xl">Kiểm tra từ vựng</h2>
          <p className="mt-2">Mỗi bài {N} câu, trộn 5 dạng: chọn nghĩa, chọn từ, nghe chọn từ, gõ từ, điền vào câu. Từ nào sai sẽ được đưa lại vào thẻ ôn hôm nay.</p>

          <p className="mut mt-4">Lấy từ</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className={chip(src === "studied")} onClick={() => setSrc("studied")}>
              Từ đã học ({studied.length})
            </button>
            <button type="button" className={chip(src === "all")} onClick={() => setSrc("all")}>
              Tất cả ({deckWords.length})
            </button>
          </div>
          <p className="mut mt-3">Bộ thẻ</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {(
              [
                ["both", "Tất cả bộ"],
                ["word", "Từ đơn"],
                ["colloc", "Cụm từ"],
                ["mine", "Của tôi"],
              ] as [Deck, string][]
            ).map(([d, l]) => (
              <button key={d} type="button" className={chip(deck === d)} onClick={() => setDeck(d)}>
                {l}
              </button>
            ))}
          </div>

          {pool.length < 4 ? (
            <p className="mt-4 text-bad">
              Cần ít nhất 4 từ để làm bài. Anh học thêm ở tab{" "}
              <a className="underline" href="#the-tu">
                Thẻ từ
              </a>{" "}
              hoặc chọn “Tất cả”.
            </p>
          ) : (
            <button type="button" className="btn btn-y mt-5" onClick={startQuiz}>
              Bắt đầu ({Math.min(N, pool.length)} câu)
            </button>
          )}
        </div>
      </section>
    );
  }

  /* --- Màn hình kết quả --- */
  if (k >= qs.length) {
    const right = answers.filter((a) => a.ok).length;
    const wrong = answers.filter((a) => !a.ok);
    return (
      <section>
        <div className="card">
          <p className="head text-6xl">
            {right}/{qs.length}
          </p>
          <p className="mt-1 text-lg">{right === qs.length ? "Tuyệt vời, đúng hết!" : right >= qs.length * 0.7 ? "Khá tốt!" : "Ôn lại mấy từ sai rồi làm lại nhé."}</p>
          {wrong.length > 0 && <p className="mut mt-1">{wrong.length} từ sai đã được đưa lại vào thẻ ôn hôm nay.</p>}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-y" onClick={startQuiz}>
              Làm bài mới
            </button>
            <button type="button" className="btn" onClick={() => setQs(null)}>
              Đổi lựa chọn
            </button>
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="card">
            <h2 className="mb-2 text-2xl">Từ cần ôn</h2>
            {wrong.map((a, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 border-b border-line py-2.5 last:border-0">
                <b className="text-lg">{a.q.w.en}</b>
                <button type="button" className="btn btn-sm" onClick={() => say(a.q.w.en, slow)} aria-label={"Nghe " + a.q.w.en}>
                  <Speaker />
                </button>
                <span>{a.q.w.vi}</span>
                <span className="mut w-full">
                  Anh chọn: <span className="text-bad">{a.given || "(bỏ trống)"}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  /* --- Màn hình câu hỏi --- */
  const q = qs[k];
  const answered = given !== null;

  const submit = (g: string) => {
    if (answered) return;
    const ok = norm(g) === norm(q.answer);
    setGiven(g);
    setAnswers((a) => [...a, { q, given: g, ok }]);
    if (!ok) setBox(q.w.id, false);
    if (q.type !== "listen") say(q.w.en, slow);
  };

  const next = () => {
    setK(k + 1);
    setGiven(null);
    setTyped("");
    const nq = qs[k + 1];
    if (nq?.type === "listen") setTimeout(() => say(nq.w.en, slow), 150);
  };

  const optClass = (o: string) => {
    if (!answered) return "btn w-full justify-start text-left";
    if (norm(o) === norm(q.answer)) return "btn w-full justify-start text-left !border-ok !bg-ok !text-white";
    if (o === given) return "btn w-full justify-start text-left !border-bad !bg-bad !text-white";
    return "btn w-full justify-start text-left opacity-60";
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="mut">
          Câu {k + 1}/{qs.length} · {QTYPE_LABEL[q.type]}
        </span>
        <span className="mut">Đúng {answers.filter((a) => a.ok).length}</span>
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-soft">
        <i className="block h-full bg-yel" style={{ width: (k / qs.length) * 100 + "%" }} />
      </div>

      <div className="card">
        {q.type === "listen" ? (
          <button type="button" className="btn btn-pri" onClick={() => say(q.w.en, slow)}>
            <Speaker /> Nghe lại
          </button>
        ) : (
          <p className={q.type === "cloze" ? "text-xl leading-snug font-semibold" : "head text-[clamp(30px,6vw,44px)]"}>{q.prompt}</p>
        )}
        {q.type === "cloze" && <p className="mut mt-1">{q.w.vi}</p>}

        {q.type === "type" ? (
          <div className="mt-4">
            <input
              className="field"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              placeholder="Gõ từ tiếng Anh…"
              value={answered ? (given ?? "") : typed}
              readOnly={answered}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (answered) next();
                  else if (typed.trim()) submit(typed);
                }
              }}
            />
            {!answered && (
              <button type="button" className="btn btn-y mt-3" onClick={() => typed.trim() && submit(typed)}>
                Kiểm tra
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid gap-2">
            {q.options.map((o, i) => (
              <button key={i} type="button" className={optClass(o)} onClick={() => submit(o)}>
                {o}
              </button>
            ))}
          </div>
        )}

        {answered && (
          <div className="mt-4">
            <p className={answers[answers.length - 1]?.ok ? "font-semibold text-ok" : "font-semibold text-bad"}>
              {answers[answers.length - 1]?.ok ? "Đúng rồi!" : "Chưa đúng."}
            </p>
            <p className="mt-1">
              <b>{q.w.en}</b> {q.w.ipa && <span className="text-mut">{q.w.ipa}</span>} · {q.w.vi}
            </p>
            <p className="mut mt-1">{q.w.ex}</p>
            <button type="button" className="btn btn-y mt-3" onClick={next}>
              {k + 1 >= qs.length ? "Xem kết quả" : "Câu tiếp →"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
