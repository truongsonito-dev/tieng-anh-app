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

function getRecCtor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Bấm start() để nghe, nói xong tự dừng (hoặc bấm stop()).
 * onDone nhận toàn bộ câu nghe được.
 *
 * Ghi chú cho iPhone (Safari):
 * - Sau stop(), Safari đôi khi không báo "đã dừng" -> giao diện tự kết thúc sau 1,2 giây.
 * - Safari không cho bật mic mới khi lượt cũ chưa nhả hẳn -> dùng MỘT bộ nhận giọng cho mọi lượt,
 *   nếu lượt cũ chưa nhả thì hủy nó rồi bật lại ngay khi nó nhả (tối đa chờ 1 giây).
 */
export function useMic() {
  const [supported] = useState(() => !!getRecCtor());
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const recRef = useRef<Rec | null>(null);
  const busyRef = useRef(false); // trình duyệt còn giữ mic (chưa báo onend)
  const activeRef = useRef(false); // giao diện đang ở lượt nghe
  const pendingRef = useRef<((t: string) => void) | null>(null);
  const doneRef = useRef<((t: string) => void) | null>(null);
  const finalRef = useRef("");
  const liveRef = useRef("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Kết thúc lượt nghe trên giao diện đúng một lần.
  const finish = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setListening(false);
    const cb = doneRef.current;
    doneRef.current = null;
    cb?.((finalRef.current || liveRef.current).trim());
  }, []);

  const getRec = useCallback((): Rec | null => {
    if (recRef.current) return recRef.current;
    const Ctor = getRecCtor();
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      if (!activeRef.current) return;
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
      if (!activeRef.current) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        setError("Chưa cho phép dùng mic. Trên iPhone: Cài đặt → Safari → Micrô → Cho phép, và bật Đọc chính tả.");
      else if (e.error === "no-speech") setError("Không nghe thấy gì, anh nói to hơn chút nhé.");
      else if (e.error !== "aborted") setError("Mic lỗi: " + e.error);
    };
    rec.onend = () => {
      busyRef.current = false;
      const next = pendingRef.current;
      pendingRef.current = null;
      if (next) begin(next);
      else finish();
    };
    recRef.current = rec;
    return rec;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finish]);

  const stop = useCallback(() => {
    const rec = recRef.current;
    if (rec && busyRef.current) {
      try {
        rec.stop();
      } catch {}
    }
    // Chờ chữ cuối cùng tối đa 1,2 giây rồi tự kết thúc.
    timers.current.push(setTimeout(finish, 1200));
  }, [finish]);

  function begin(onDone: (t: string) => void) {
    const rec = getRec();
    if (!rec) return;
    finalRef.current = "";
    liveRef.current = "";
    doneRef.current = onDone;
    activeRef.current = true;
    setText("");
    setError("");
    setListening(true);
    try {
      rec.start();
      busyRef.current = true;
      timers.current.push(setTimeout(stop, 15000));
    } catch {
      // Trình duyệt còn giữ lượt cũ: hủy rồi thử lại một lần.
      try {
        rec.abort?.();
      } catch {}
      timers.current.push(
        setTimeout(() => {
          try {
            rec.start();
            busyRef.current = true;
            timers.current.push(setTimeout(stop, 15000));
          } catch {
            setError("Mic đang bận, anh bấm Nói lại lần nữa nhé.");
            finish();
          }
        }, 400),
      );
    }
  }

  const start = useCallback(
    (onDone: (t: string) => void) => {
      if (!getRecCtor()) return;
      speechSynthesis?.cancel();
      clearTimers();
      if (activeRef.current) {
        activeRef.current = false;
        doneRef.current = null;
      }
      if (busyRef.current && recRef.current) {
        // Lượt cũ chưa nhả mic: hủy, bật lượt mới khi nó báo đã dừng.
        pendingRef.current = onDone;
        setListening(true);
        setText("");
        try {
          recRef.current.abort?.();
        } catch {}
        timers.current.push(
          setTimeout(() => {
            if (pendingRef.current) {
              const next = pendingRef.current;
              pendingRef.current = null;
              busyRef.current = false;
              begin(next);
            }
          }, 1000),
        );
        return;
      }
      begin(onDone);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return { supported, listening, text, error, start, stop };
}
