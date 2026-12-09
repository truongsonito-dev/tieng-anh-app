"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SENTENCES, type GoalKey } from "@/lib/data";
import { grade, type Graded } from "@/lib/grade";
import { isIOS, say, useMic } from "@/lib/speech";
import AzureAssess from "./AzureAssess";
import GradeView from "./GradeView";
import PronounceTips from "./PronounceTips";
import TopicChips, { type TopicSel } from "./TopicChips";
import { Mic, Speaker } from "./icons";

export default function SpeakTab({ bump, slow }: { bump: (k: GoalKey) => void; slow: boolean }) {
  const [topic, setTopic] = useState<TopicSel>("ngay");
  const list = useMemo(() => SENTENCES.filter((x) => topic === "all" || x.t === topic), [topic]);
  const [i, setI] = useState(0);
  const [res, setRes] = useState<{ g: Graded; heard: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [miss, setMiss] = useState(false);
  const [ios] = useState(isIOS);
  const done = useRef(new Set<string>());
  const lastGraded = useRef("");
  const mic = useMic();
  const s = list[i] ?? list[0];
  // Có cấu hình Azure trên server thì dùng ghi âm + chấm phát âm thật
  const [azure, setAzure] = useState(false);
  useEffect(() => {
    fetch("/api/assess")
      .then((r) => (r.ok ? r.json() : null))
      .then((o) => setAzure(!!o?.enabled))
      .catch(() => {});
  }, []);

  const count = () => {
    if (!done.current.has(s.en)) {
      done.current.add(s.en);
      bump("s");
    }
  };

  const clear = () => {
    setRes(null);
    setTyped("");
    setMiss(false);
    lastGraded.current = "";
  };

  const go = (d: number) => {
    setI((i + d + list.length) % list.length);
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
      <TopicChips
        value={topic}
        onChange={(t) => {
          setTopic(t);
          setI(0);
          clear();
        }}
      />
      <div className="card">
        <p className="mut">
          Câu {i + 1}/{list.length}
        </p>
        <p className="mt-1 text-[clamp(22px,4vw,28px)] leading-snug font-semibold">{s.en}</p>
        <p className="mut mt-1 text-base">{s.vi}</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-pri" onClick={() => say(s.en, slow)}>
            <Speaker /> Nghe mẫu
          </button>
          {mic.supported && !azure && (
            <button type="button" className={`btn ${mic.listening ? "btn-live" : "btn-y"}`} onClick={speak}>
              <Mic /> {mic.listening ? "Dừng" : "Nói"}
            </button>
          )}
        </div>

        {azure ? (
          <>
            <AzureAssess key={s.en} sentence={s.en} onScored={count} />
            <details className="mt-5 border-t-2 border-dashed border-line pt-3">
              <summary className="mut cursor-pointer">Cách khác: gõ hoặc micro bàn phím (chỉ so chữ)</summary>
              {dictBox}
              {res && <GradeView g={res.g} heard={res.heard} />}
            </details>
          </>
        ) : (
          <>
            {mic.listening && <div className="mt-4 min-h-11 rounded-lg bg-soft px-3 py-2.5">{mic.text || "Đang nghe…"}</div>}
            {mic.error && <p className="mt-3 text-bad">{mic.error}</p>}
            {miss && !mic.listening && <p className="mt-3 text-bad">Máy chưa nghe được câu nào. Anh bấm Nói thử lại, hoặc dùng ô bên dưới.</p>}

            {!mic.supported && dictBox}
            {res && (
              <>
                <GradeView g={res.g} heard={res.heard} />
                <PronounceTips key={s.en + "|" + res.heard} sentence={s.en} heard={res.heard} g={res.g} />
              </>
            )}
            {mic.supported && dictBox}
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
