"use client";

import { useMemo, useState } from "react";
import { SENTENCES, type GoalKey } from "@/lib/data";
import { grade, type Graded } from "@/lib/grade";
import { say } from "@/lib/speech";
import GradeView from "./GradeView";
import TopicChips, { type TopicSel } from "./TopicChips";
import { Speaker } from "./icons";

export default function DictationTab({ bump, slow }: { bump: (k: GoalKey) => void; slow: boolean }) {
  const [topic, setTopic] = useState<TopicSel>("ngay");
  const [seed] = useState(() => Math.random());
  // Trộn thứ tự câu trong nhóm đang chọn
  const order = useMemo(() => {
    const idx = SENTENCES.map((_, i) => i).filter((i) => topic === "all" || SENTENCES[i].t === topic);
    return idx.sort((a, b) => Math.sin(a * 999 + seed * 1e4) - Math.sin(b * 999 + seed * 1e4));
  }, [topic, seed]);
  const [k, setK] = useState(0);
  const [val, setVal] = useState("");
  const [res, setRes] = useState<Graded | null>(null);
  const [show, setShow] = useState(false);
  const [counted, setCounted] = useState(false);

  const s = SENTENCES[order[k]];

  const check = () => {
    if (!val.trim()) return;
    setRes(grade(s.en, val));
    setShow(false);
    if (!counted) {
      setCounted(true);
      bump("d");
    }
  };

  const next = () => {
    const nk = (k + 1) % order.length;
    setK(nk);
    setVal("");
    setRes(null);
    setShow(false);
    setCounted(false);
    say(SENTENCES[order[nk]].en, slow);
  };

  return (
    <section>
      <TopicChips
        value={topic}
        onChange={(t) => {
          setTopic(t);
          setK(0);
          setVal("");
          setRes(null);
          setShow(false);
          setCounted(false);
        }}
      />
      <div className="card">
        <p className="mut">
          Câu {k + 1}/{order.length} · nghe rồi gõ lại
        </p>
        <div className="my-3.5 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-pri" onClick={() => say(s.en, slow)}>
            <Speaker /> Nghe
          </button>
          <button type="button" className="btn" onClick={() => say(s.en, true)}>
            Nghe chậm
          </button>
        </div>
        <label htmlFor="dIn" className="mut">
          Gõ lại câu anh nghe được
        </label>
        <textarea
          id="dIn"
          rows={2}
          className="field mt-1"
          autoComplete="off"
          spellCheck={false}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              check();
            }
          }}
        />
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-y" onClick={check}>
            Kiểm tra
          </button>
          <button type="button" className="btn" onClick={() => setShow(true)}>
            Xem đáp án
          </button>
          <button type="button" className="btn" onClick={next}>
            Câu tiếp
          </button>
        </div>
        {res && <GradeView g={res} note={s.vi} />}
        {show && (
          <div className="mt-4">
            <p className="font-semibold">{s.en}</p>
            <p className="mut">{s.vi}</p>
          </div>
        )}
      </div>
    </section>
  );
}
