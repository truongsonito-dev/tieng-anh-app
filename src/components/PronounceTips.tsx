"use client";

import { useState } from "react";
import type { Graded } from "@/lib/grade";
import { say } from "@/lib/speech";
import { Speaker } from "./icons";

type Tip = { word: string; ipa: string; tip: string };

/** Nút "Hỏi AI cách đọc" + danh sách gợi ý cho các chữ bị gạch đỏ. */
export default function PronounceTips({ sentence, heard, g }: { sentence: string; heard: string; g: Graded }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState<{ tips: Tip[]; sentence: string } | null>(null);

  const missed = g.words.filter((w) => w.ok === false).map((w) => w.w.replace(/[^A-Za-z'’-]/g, ""));

  const ask = async () => {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/pronounce", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sentence, heard, missed }),
      });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error || "Lỗi");
      setData(o);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không hỏi được, thử lại nhé.");
    } finally {
      setBusy(false);
    }
  };

  if (!data)
    return (
      <div className="mt-3">
        <button type="button" className="btn btn-pri" onClick={ask} disabled={busy}>
          {busy ? "AI đang xem…" : missed.length ? `Hỏi AI cách đọc ${missed.length} chữ đỏ` : "Hỏi AI mẹo đọc câu này"}
        </button>
        {err && <p className="mt-2 text-bad">{err}</p>}
      </div>
    );

  return (
    <div className="mt-4 rounded-xl border-l-4 border-yel bg-soft p-4">
      <p className="mb-2 font-semibold">Gợi ý cách đọc</p>
      {data.tips.map((t, i) => (
        <div key={i} className="border-b border-line py-2.5 last:border-0">
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-lg">{t.word}</b>
            <span className="text-mut">{t.ipa}</span>
            <button type="button" className="btn btn-sm" onClick={() => say(t.word, true)} aria-label={"Nghe " + t.word}>
              <Speaker />
            </button>
          </div>
          <p className="mt-1">{t.tip}</p>
        </div>
      ))}
      {data.sentence && <p className="mt-2">{data.sentence}</p>}
      <p className="mut mt-2">AI chỉ dựa vào chữ máy nghe được, nên đây là gợi ý, không phải chấm âm thanh.</p>
    </div>
  );
}
