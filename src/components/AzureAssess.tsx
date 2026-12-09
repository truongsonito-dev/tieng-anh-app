"use client";

import { useEffect, useState } from "react";
import { useRecorder } from "@/lib/recorder";
import { say } from "@/lib/speech";
import type { Graded } from "@/lib/grade";
import { Mic, Speaker } from "./icons";
import PronounceTips from "./PronounceTips";

type Phon = { p: string; score: number | null };
type W = { word: string; score: number | null; error: string; phonemes: Phon[] };
type Result = {
  heard: string;
  scores: { pron: number | null; accuracy: number | null; fluency: number | null; completeness: number | null };
  words: W[];
};

const tone = (n: number | null) => (n === null ? "text-mut" : n >= 80 ? "text-ok" : n >= 60 ? "text-[#b7791f] dark:text-yel" : "text-bad");
const bar = (n: number | null) => (n === null ? "bg-soft" : n >= 80 ? "bg-ok" : n >= 60 ? "bg-yel" : "bg-bad");

const ERR: Record<string, string> = {
  Omission: "bỏ sót chữ này",
  Insertion: "đọc thừa",
  Mispronunciation: "đọc sai",
  UnexpectedBreak: "ngắt nghỉ không đúng chỗ",
  MissingBreak: "thiếu chỗ ngắt",
  Monotone: "giọng đều đều",
};

/** Nút Ghi âm → gửi Azure chấm → hiện điểm từng chữ, từng âm. */
export default function AzureAssess({ sentence, onScored }: { sentence: string; onScored: () => void }) {
  const rec = useRecorder();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const send = async (wav: Blob | null) => {
    if (!wav) return setErr("Đoạn ghi âm quá ngắn, anh bấm Ghi âm rồi đọc cả câu nhé.");
    setAudioUrl(URL.createObjectURL(wav));
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/assess?text=" + encodeURIComponent(sentence), {
        method: "POST",
        headers: { "content-type": "audio/wav" },
        body: wav,
      });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error || "Lỗi");
      setRes(o);
      setOpen(null);
      onScored();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không chấm được, thử lại nhé.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = () => {
    if (rec.recording) return rec.stop();
    setRes(null);
    setErr("");
    rec.start(send);
  };

  // Chuyển sang dạng Graded để dùng lại nút "Hỏi AI cách đọc"
  const graded: Graded | null = res
    ? {
        pct: res.scores.pron ?? 0,
        words: res.words
          .filter((w) => w.error !== "Insertion")
          .map((w) => ({ w: w.word, ok: w.error === "None" && (w.score ?? 0) >= 60 })),
      }
    : null;

  const s = res?.scores;
  return (
    <div className="mt-4">
      <button type="button" className={`btn ${rec.recording ? "btn-live" : "btn-y"}`} onClick={toggle} disabled={busy}>
        <Mic /> {busy ? "Đang chấm…" : rec.recording ? `Dừng (${rec.seconds}s)` : res ? "Ghi âm lại" : "Ghi âm & chấm"}
      </button>
      {rec.recording && <p className="mut mt-2">Đang ghi âm… đọc cả câu rồi bấm Dừng.</p>}
      {(rec.error || err) && <p className="mt-2 text-bad">{rec.error || err}</p>}

      {res && s && (
        <div className="mt-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
              <p className={`head text-5xl ${tone(s.pron)}`}>{s.pron ?? "–"}</p>
              <p className="mut">Điểm phát âm</p>
            </div>
            <div className="grid min-w-[220px] flex-1 gap-1.5">
              {(
                [
                  ["Chính xác", s.accuracy],
                  ["Trôi chảy", s.fluency],
                  ["Đầy đủ", s.completeness],
                ] as [string, number | null][]
              ).map(([l, n]) => (
                <div key={l} className="grid grid-cols-[80px_minmax(0,1fr)_32px] items-center gap-2 text-sm">
                  <span>{l}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-soft">
                    <i className={`block h-full ${bar(n)}`} style={{ width: (n ?? 0) + "%" }} />
                  </span>
                  <span className="text-right">{n ?? "–"}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="mut mt-4">Bấm vào từng chữ để xem âm nào sai:</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {res.words.map((w, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className={`rounded-lg border px-2 py-1 text-lg font-semibold ${open === i ? "border-blue" : "border-line"} ${
                  w.error === "Omission" ? "text-mut line-through" : w.error === "Insertion" ? "text-mut italic" : tone(w.score)
                }`}
              >
                {w.word}
              </button>
            ))}
          </div>

          {open !== null && res.words[open] && (
            <div className="mt-3 rounded-xl bg-soft p-3">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-lg">{res.words[open].word}</b>
                <span className={tone(res.words[open].score)}>{res.words[open].score ?? "–"} điểm</span>
                {res.words[open].error !== "None" && <span className="text-bad">· {ERR[res.words[open].error] ?? res.words[open].error}</span>}
                <button type="button" className="btn btn-sm" onClick={() => say(res.words[open].word, true)} aria-label="Nghe mẫu">
                  <Speaker /> Mẫu
                </button>
              </div>
              {res.words[open].phonemes.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {res.words[open].phonemes.map((ph, j) => (
                    <span key={j} className="rounded-md bg-card px-2 py-1 text-center">
                      <span className={`block text-lg font-semibold ${tone(ph.score)}`}>/{ph.p}/</span>
                      <span className="text-[13px] text-mut">{ph.score ?? "–"}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <p className="mut mt-3">
            Azure nghe được: “{res.heard}” · <span className="text-ok">xanh ≥ 80</span> · vàng 60–79 · <span className="text-bad">đỏ &lt; 60</span>
          </p>
          {audioUrl && (
            <div className="mt-3">
              <p className="mut mb-1">Nghe lại giọng anh:</p>
              <audio controls src={audioUrl} className="w-full max-w-md" />
            </div>
          )}
          {graded && <PronounceTips key={res.heard + sentence} sentence={sentence} heard={res.heard} g={graded} />}
        </div>
      )}
    </div>
  );
}
