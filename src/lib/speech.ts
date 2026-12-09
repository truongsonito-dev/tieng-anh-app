"use client";

import { useCallback, useRef, useState } from "react";

/* ---------- Đọc to (Text-to-Speech của trình duyệt) ---------- */

let cachedVoice: SpeechSynthesisVoice | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (cachedVoice) return cachedVoice;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  // Ưu tiên giọng tự nhiên: Edge "Online (Natural)", Chrome "Google US English", Safari "Samantha".
  const prefer = [/natural/i, /google us english/i, /samantha/i, /aria|jenny|guy/i, /en-us/i];
  for (const re of prefer) {
    const v = voices.find((x) => re.test(x.name) || re.test(x.lang));
    if (v) return (cachedVoice = v);
  }
  return (cachedVoice = voices[0] ?? null);
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickVoice();
  };
}

export function say(text: string, slow = false): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? "en-US";
    u.rate = slow ? 0.7 : 0.95;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

/* ---------- Nghe giọng nói (Speech Recognition) ---------- */

type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function getRecCtor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Bấm start() để nghe, nói xong tự dừng (hoặc bấm stop()).
 * onDone nhận toàn bộ câu nghe được.
 */
export function useMic() {
  const [supported] = useState(() => !!getRecCtor());
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const recRef = useRef<Rec | null>(null);
  const doneRef = useRef<((t: string) => void) | null>(null);
  const finalRef = useRef("");
  const liveRef = useRef("");

  const start = useCallback((onDone: (t: string) => void) => {
    const Ctor = getRecCtor();
    if (!Ctor) return;
    speechSynthesis?.cancel();
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    finalRef.current = "";
    liveRef.current = "";
    doneRef.current = onDone;
    setText("");
    setError("");
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current = (finalRef.current + " " + r[0].transcript).trim();
        else interim += r[0].transcript;
      }
      liveRef.current = (finalRef.current + " " + interim).trim();
      setText(liveRef.current);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") setError("Trình duyệt chưa cho dùng mic. Bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép.");
      else if (e.error === "no-speech") setError("Không nghe thấy gì, anh nói to hơn chút nhé.");
      else if (e.error !== "aborted") setError("Mic lỗi: " + e.error);
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      const t = (finalRef.current || liveRef.current).trim();
      const cb = doneRef.current;
      doneRef.current = null;
      cb?.(t);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, []);

  const stop = useCallback(() => recRef.current?.stop(), []);

  return { supported, listening, text, error, start, stop };
}
