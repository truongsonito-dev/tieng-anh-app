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
  abort?: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

/** iPhone / iPad: nhận giọng của Safari không ổn định từ lượt thứ 2, nên không dùng. */
export function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function getRecCtor(): (new () => Rec) | null {
  if (typeof window === "undefined" || isIOS()) return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Bấm start() để nghe, nói xong tự dừng (hoặc bấm stop()).
 * onDone nhận toàn bộ câu nghe được ("" nếu không nghe được gì).
 *
 * iPhone (Safari) hay lỗi nhận giọng: không báo dừng, hoặc lượt sau không trả chữ.
 * Vì vậy mỗi lượt dùng một bộ nhận giọng MỚI, bộ cũ bị hủy hẳn; giao diện tự kết thúc
 * sau 1,2 giây khi bấm Dừng và tối đa 15 giây mỗi lượt. Nếu vẫn không có chữ, các tab
 * hướng dẫn dùng micro của bàn phím iPhone (đọc chính tả) – cách này luôn chạy.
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
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const kill = (rec: Rec | null) => {
    if (!rec) return;
    rec.onresult = null;
    rec.onend = null;
    rec.onerror = null;
    try {
      rec.abort?.();
    } catch {}
  };

  // Kết thúc lượt nghe đúng một lần.
  const finish = useCallback(() => {
    clearTimers();
    kill(recRef.current);
    recRef.current = null;
    setListening(false);
    const cb = doneRef.current;
    doneRef.current = null;
    cb?.((finalRef.current || liveRef.current).trim());
  }, []);

  const stop = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return finish();
    try {
      rec.stop();
    } catch {}
    timers.current.push(setTimeout(finish, 1200));
  }, [finish]);

  const start = useCallback(
    (onDone: (t: string) => void) => {
      const Ctor = getRecCtor();
      if (!Ctor) return;
      // Hủy hẳn lượt cũ (không gọi onDone của lượt cũ)
      clearTimers();
      doneRef.current = null;
      kill(recRef.current);
      recRef.current = null;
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
        if (e.error === "not-allowed" || e.error === "service-not-allowed")
          setError("Chưa cho phép dùng mic. Trên iPhone: Cài đặt → Safari → Micrô → Cho phép, và bật Đọc chính tả.");
        else if (e.error !== "aborted" && e.error !== "no-speech") setError("Mic lỗi: " + e.error);
        finish();
      };
      rec.onend = finish;
      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
        timers.current.push(setTimeout(stop, 15000));
      } catch {
        finish();
      }
    },
    [finish, stop],
  );

  return { supported, listening, text, error, start, stop };
}
