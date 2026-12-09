"use client";

import { useRef, useState } from "react";
import { SENTENCES, type GoalKey } from "@/lib/data";
import { grade, type Graded } from "@/lib/grade";
import { isIOS, say, useMic } from "@/lib/speech";
import GradeView from "./GradeView";
import { Mic, Speaker } from "./icons";

export default function SpeakTab({ bump, slow }: { bump: (k: GoalKey) => void; slow: boolean }) {
  const [i, setI] = useState(0);
  const [res, setRes] = useState<{ g: Graded; heard: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [miss, setMiss] = useState(false);
  const [ios] = useState(isIOS);
  const done = useRef(new Set<number>());
  const lastGraded = useRef("");
  const mic = useMic();
  const s = SENTENCES[i];

  const count = () => {
    if (!done.current.has(i)) {
      done.current.add(i);
      bump("s");
    }
  };

  const go = (d: number) => {
    setI((i + d + SENTENCES.length) % SENTENCES.length);
    setRes(null);
    setTyped("");
    setMiss(false);
    lastGraded.current = "";
  };

  const gradeText = (t: string) => {
    t = t.trim();
    if (!t || t === lastGraded.current) return;
    lastGraded.current = t;
    setMiss(false);
    setRes({ g: grade(s.en, t), heard: t });
    count();
  };

  const speak = () => {
    if (mic.listening) return mic.stop();
    setRes(null);
    setMiss(false);
    mic.start((t) => {
      if (!t) return setMiss(true);
      gradeText(t);
    });
  };

  // Ô đọc bằng micro bàn phím: đọc xong bấm "Xong"/"Return" là tự chấm.
  const dictBox = (
    <div className={mic.supported ? "mt-5 border-t-2 border-dashed border-line pt-4" : "mt-4"}>
      <label htmlFor="sType" className={mic.supported ? "mut" : "font-semibold"}>
        {mic.supported
          ? "Hoặc gõ / đọc bằng micro bàn phím rồi bấm Chấm điểm"
          : ios
            ? "Bấm vào ô → bấm 🎤 trên bàn phím (chuyển bàn phím sang English) → đọc câu → bấm Xong"
            : "Đọc to rồi gõ lại câu anh vừa nói, hoặc dùng micro của bàn phím"}
      </label>
      <textarea
        id="sType"
        rows={ios ? 3 : 2}
        className={`field mt-2 ${mic.supported ? "" : "text-lg"}`}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        placeholder={ios ? "Bấm vào đây rồi bấm 🎤 trên bàn phím" : ""}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={() => gradeText(typed)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLTextAreaElement).blur();
          }
        }}
      />
      <div className="mt-2 flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-y" onClick={() => gradeText(typed)}>
          Chấm điểm
        </button>
        {typed && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setTyped("");
              setRes(null);
              lastGraded.current = "";
            }}
          >
            Xóa, đọc lại
          </button>
        )}
      </div>
    </div>
  );

  return (
    <section>
      <div className="card">
        <p className="mut">
          Câu {i + 1}/{SENTENCES.length}
        </p>
        <p className="mt-1 text-[clamp(22px,4vw,28px)] leading-snug font-semibold">{s.en}</p>
        <p className="mut mt-1 text-base">{s.vi}</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-pri" onClick={() => say(s.en, slow)}>
            <Speaker /> Nghe mẫu
          </button>
          {mic.supported && (
            <button type="button" className={`btn ${mic.listening ? "btn-live" : "btn-y"}`} onClick={speak}>
              <Mic /> {mic.listening ? "Dừng" : "Nói"}
            </button>
          )}
        </div>

        {mic.listening && <div className="mt-4 min-h-11 rounded-lg bg-soft px-3 py-2.5">{mic.text || "Đang nghe…"}</div>}
        {mic.error && <p className="mt-3 text-bad">{mic.error}</p>}
        {miss && !mic.listening && <p className="mt-3 text-bad">Máy chưa nghe được câu nào. Anh bấm Nói thử lại, hoặc dùng ô bên dưới.</p>}

        {!mic.supported && dictBox}
        {res && <GradeView g={res.g} heard={res.heard} />}
        {mic.supported && dictBox}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn" onClick={() => go(-1)}>
          Câu trước
        </button>
        <button type="button" className="btn" onClick={() => go(1)}>
          Câu tiếp
        </button>
      </div>
    </section>
  );
}
