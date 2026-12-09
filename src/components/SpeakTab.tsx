"use client";

import { useRef, useState } from "react";
import { SENTENCES, type GoalKey } from "@/lib/data";
import { grade, type Graded } from "@/lib/grade";
import { say, useMic } from "@/lib/speech";
import GradeView from "./GradeView";
import { Mic, Speaker } from "./icons";

export default function SpeakTab({ bump, slow }: { bump: (k: GoalKey) => void; slow: boolean }) {
  const [i, setI] = useState(0);
  const [res, setRes] = useState<{ g: Graded; heard: string } | null>(null);
  const [selfMsg, setSelfMsg] = useState("");
  const [typed, setTyped] = useState("");
  const [miss, setMiss] = useState(false);
  const done = useRef(new Set<number>());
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
    setSelfMsg("");
    setTyped("");
    setMiss(false);
  };

  const speak = () => {
    if (mic.listening) return mic.stop();
    setRes(null);
    setMiss(false);
    mic.start((t) => {
      if (!t) return setMiss(true);
      setRes({ g: grade(s.en, t), heard: t });
      count();
    });
  };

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
        {miss && !mic.listening && (
          <p className="mt-3 text-bad">Máy chưa nghe được câu nào. Anh bấm Nói thử lại, hoặc dùng ô bên dưới với micro của bàn phím.</p>
        )}
        {res && <GradeView g={res.g} heard={res.heard} />}

        <div className="mt-5 border-t-2 border-dashed border-line pt-4">
          <label htmlFor="sType" className="mut">
            Hoặc đọc bằng micro bàn phím: bấm vào ô, bấm biểu tượng micro trên bàn phím, đọc câu rồi bấm Chấm điểm
          </label>
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input
              id="sType"
              className="field"
              autoComplete="off"
              autoCapitalize="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  (e.target as HTMLInputElement).blur();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-y"
              onClick={() => {
                const t = typed.trim();
                if (!t) return;
                setMiss(false);
                setRes({ g: grade(s.en, t), heard: t });
                count();
              }}
            >
              Chấm điểm
            </button>
          </div>
        </div>

        {!mic.supported && (
          <>
            <p className="mut mt-4">Trình duyệt này chưa hỗ trợ mic. Mở bằng Chrome hoặc Edge để được chấm phát âm. Ở đây anh nghe, đọc to theo rồi tự chấm.</p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              <button type="button" className="btn" onClick={() => setSelfMsg("Nghe chậm vài lần rồi đọc lại nhé.")}>
                Chưa ổn
              </button>
              <button
                type="button"
                className="btn btn-y"
                onClick={() => {
                  count();
                  setSelfMsg("Tốt, sang câu tiếp.");
                }}
              >
                Đọc được rồi
              </button>
            </div>
            {selfMsg && <p className="mt-2">{selfMsg}</p>}
          </>
        )}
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
