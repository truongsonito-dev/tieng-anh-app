"use client";

import { useMemo, useState } from "react";
import { TOPICS, WORDS, type Topic } from "@/lib/data";
import { today } from "@/lib/date";
import { learnedCount, type Progress } from "@/lib/progress";
import { say } from "@/lib/speech";
import { Speaker } from "./icons";

export default function VocabTab({ p, setBox, slow }: { p: Progress; setBox: (id: string, ok: boolean) => void; slow: boolean }) {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [flipped, setFlipped] = useState(false);
  const [curId, setCurId] = useState<string | null>(null);

  const words = useMemo(() => WORDS.filter((w) => topic === "all" || w.t === topic), [topic]);
  const t = today();
  const queue = [...words.filter((w) => p.box[w.id] && p.box[w.id].n <= t), ...words.filter((w) => !p.box[w.id])];
  const w = queue.find((x) => x.id === curId) ?? queue[0];

  const answer = (ok: boolean) => {
    if (!w) return;
    setBox(w.id, ok);
    setFlipped(false);
    const rest = queue.filter((x) => x.id !== w.id);
    setCurId(ok ? (rest[0]?.id ?? null) : (rest[0]?.id ?? w.id));
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2">
        {([["all", "Tất cả"], ...Object.entries(TOPICS)] as [Topic | "all", string][]).map(([k, v]) => (
          <button
            key={k}
            type="button"
            className={`btn btn-sm ${topic === k ? "btn-on" : ""}`}
            onClick={() => {
              setTopic(k);
              setCurId(null);
              setFlipped(false);
            }}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="card">
        {!w ? (
          <>
            <h2 className="text-3xl">Xong thẻ hôm nay</h2>
            <p className="mt-2">
              Các từ đã ôn sẽ quay lại đúng ngày cần nhắc. Chuyển sang{" "}
              <a className="underline" href="#luyen-noi">
                luyện nói
              </a>{" "}
              nhé.
            </p>
          </>
        ) : (
          <>
            <span className="rounded-md bg-soft px-2 py-0.5 text-[13px]">{TOPICS[w.t]}</span>
            <p className="head mt-3.5 mb-1 text-[clamp(36px,7vw,52px)]">{w.en}</p>
            <p className="text-[17px] text-mut">{w.ipa}</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-pri" onClick={() => say(w.en, slow)}>
                <Speaker /> Nghe
              </button>
              {!flipped && (
                <button
                  type="button"
                  className="btn btn-y"
                  onClick={() => {
                    setFlipped(true);
                    say(w.en, slow);
                  }}
                >
                  Lật thẻ
                </button>
              )}
            </div>
            {flipped && (
              <div className="mt-4 border-t-2 border-dashed border-line pt-4">
                <p className="text-xl font-semibold">{w.vi}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2">
                  {w.ex}
                  <button type="button" className="btn btn-sm" onClick={() => say(w.ex, slow)} aria-label="Nghe câu ví dụ">
                    <Speaker />
                  </button>
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button type="button" className="btn" onClick={() => answer(false)}>
                    Chưa nhớ
                  </button>
                  <button type="button" className="btn btn-y" onClick={() => answer(true)}>
                    Nhớ rồi
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <p className="mut">
        Đã thuộc {learnedCount(p, words.map((x) => x.id))}/{words.length} từ · còn {queue.length} thẻ cần ôn hôm nay
      </p>
    </section>
  );
}
