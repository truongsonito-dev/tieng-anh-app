"use client";

import { useEffect, useRef, useState } from "react";
import { SCENARIOS, type GoalKey } from "@/lib/data";
import { say, useMic } from "@/lib/speech";
import { Mic, Speaker } from "./icons";

type M = { r: "ai" | "me"; t: string; fix?: string; better?: string };

export default function ChatTab({ bump, slow }: { bump: (k: GoalKey) => void; slow: boolean }) {
  const [sc, setSc] = useState(0);
  const [msgs, setMsgs] = useState<M[]>([{ r: "ai", t: SCENARIOS[0].opener }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [hint, setHint] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const mic = useMic();

  useEffect(() => {
    logRef.current?.scrollTo({ top: 1e6 });
  }, [msgs, busy]);

  const start = (i: number) => {
    setSc(i);
    setMsgs([{ r: "ai", t: SCENARIOS[i].opener }]);
    setHint("");
    setNote("");
    say(SCENARIOS[i].opener, slow);
  };

  const send = async (text?: string) => {
    const t = (text ?? input).trim();
    if (!t || busy) return;
    setInput("");
    setNote("");
    const next: M[] = [...msgs, { r: "me", t }];
    setMsgs(next);
    setBusy(true);
    bump("c");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          scenario: sc,
          messages: next.map((m) => ({ role: m.r === "ai" ? "assistant" : "user", content: m.t })),
        }),
      });
      const o = await res.json();
      if (!res.ok) throw new Error(o.error || "Lỗi");
      const withFix = next.map((m, i) => (i === next.length - 1 ? { ...m, fix: o.fix, better: o.better } : m));
      setMsgs([...withFix, { r: "ai", t: o.reply }]);
      setHint(o.hint || "");
      say(o.reply, slow);
    } catch (e) {
      setMsgs(msgs);
      setInput(t);
      setNote(e instanceof Error ? e.message : "Không gửi được, thử lại nhé.");
    } finally {
      setBusy(false);
    }
  };

  const talk = () => {
    if (mic.listening) return mic.stop();
    mic.start((t) => {
      if (t) send(t);
      else setNote("Máy chưa nghe được. Anh bấm mic thử lại, hoặc bấm vào ô gõ rồi dùng micro trên bàn phím điện thoại.");
    });
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2">
        {SCENARIOS.map((s, i) => (
          <button key={i} type="button" className={`btn btn-sm ${sc === i ? "btn-on" : ""}`} onClick={() => start(i)}>
            {s.title}
          </button>
        ))}
      </div>
      <div className="card">
        <p className="mut mb-2">{SCENARIOS[sc].desc}</p>
        <div ref={logRef} className="flex max-h-[min(60vh,520px)] flex-col gap-2.5 overflow-y-auto p-1" aria-live="polite">
          {msgs.map((m, i) =>
            m.r === "ai" ? (
              <div key={i} className="max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-soft px-3.5 py-2.5">
                {m.t}
                <br />
                <button type="button" className="btn btn-sm mt-1.5" onClick={() => say(m.t, slow)}>
                  <Speaker /> Nghe
                </button>
              </div>
            ) : (
              <div key={i} className="flex flex-col items-end gap-1.5">
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue px-3.5 py-2.5 text-white">{m.t}</div>
                {(m.fix || m.better) && (
                  <div className="max-w-[85%] border-l-4 border-yel bg-card px-2.5 py-1.5 text-sm">
                    {m.fix && <div>{m.fix}</div>}
                    {m.better && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        Nói tự nhiên hơn: <b>{m.better}</b>
                        <button type="button" className="btn btn-sm" onClick={() => say(m.better!, slow)} aria-label="Nghe câu sửa">
                          <Speaker />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ),
          )}
          {busy && <div className="mut self-start rounded-2xl bg-soft px-3.5 py-2.5">Đang trả lời…</div>}
          {mic.listening && <div className="max-w-[85%] self-end rounded-2xl bg-soft px-3.5 py-2.5">{mic.text || "Đang nghe…"}</div>}
        </div>

        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2">
          {mic.supported ? (
            <button type="button" className={`btn ${mic.listening ? "btn-live" : "btn-y"}`} onClick={talk} aria-label="Nói">
              <Mic />
            </button>
          ) : (
            <span />
          )}
          <input
            className="field"
            placeholder={mic.supported ? "Gõ hoặc bấm mic để nói tiếng Anh…" : "Gõ, hoặc bấm 🎤 trên bàn phím để nói…"}
            autoComplete="off"
            enterKeyHint="send"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button type="button" className="btn btn-pri" onClick={() => send()} disabled={busy}>
            Gửi
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          <button
            type="button"
            className="btn"
            onClick={() => setNote(hint ? "Thử nói: " + hint : 'Gợi ý: trả lời bằng một câu ngắn, ví dụ bắt đầu bằng "I think…" hoặc "Yes, we…".')}
          >
            Gợi ý câu trả lời
          </button>
          <button type="button" className="btn" onClick={() => start(sc)}>
            Bắt đầu lại
          </button>
        </div>
        {mic.error && <p className="mt-2 text-bad">{mic.error}</p>}
        {note && <p className="mt-2">{note}</p>}
      </div>
    </section>
  );
}
