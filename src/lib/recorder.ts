"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Ghi âm từ mic thành file WAV 16 kHz mono (định dạng Azure yêu cầu).
 * Dùng Web Audio API nên chạy được cả trên iPhone (Safari), không phụ thuộc bộ nhận giọng của trình duyệt.
 */

const TARGET_RATE = 16000;
const MAX_SECONDS = 20;

function downsample(buf: Float32Array, from: number): Float32Array {
  if (from === TARGET_RATE) return buf;
  const ratio = from / TARGET_RATE;
  const out = new Float32Array(Math.floor(buf.length / ratio));
  for (let i = 0; i < out.length; i++) {
    // lấy trung bình các mẫu trong khoảng để bớt nhiễu
    const start = Math.floor(i * ratio);
    const end = Math.min(buf.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += buf[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples: Float32Array): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, TARGET_RATE, true);
  v.setUint32(28, TARGET_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nodeRef = useRef<ScriptProcessorNode | null>(null);
  const chunks = useRef<Float32Array[]>([]);
  const doneRef = useRef<((wav: Blob | null) => void) | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
    const ctx = ctxRef.current;
    nodeRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    nodeRef.current = null;
    streamRef.current = null;
    setRecording(false);
    const cb = doneRef.current;
    doneRef.current = null;
    if (!ctx || !cb) return;
    const total = chunks.current.reduce((n, c) => n + c.length, 0);
    const all = new Float32Array(total);
    let off = 0;
    for (const c of chunks.current) {
      all.set(c, off);
      off += c.length;
    }
    chunks.current = [];
    cb(total > ctx.sampleRate * 0.4 ? encodeWav(downsample(all, ctx.sampleRate)) : null);
  }, []);

  const start = useCallback(
    async (onDone: (wav: Blob | null) => void) => {
      setError("");
      try {
        // Tạo AudioContext ngay trong lúc bấm nút (iPhone yêu cầu)
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") await ctx.resume();
        speechSynthesis?.cancel();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        streamRef.current = stream;
        const src = ctx.createMediaStreamSource(stream);
        const node = ctx.createScriptProcessor(4096, 1, 1);
        chunks.current = [];
        node.onaudioprocess = (e) => chunks.current.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        src.connect(node);
        node.connect(ctx.destination);
        nodeRef.current = node;
        doneRef.current = onDone;
        setSeconds(0);
        setRecording(true);
        const t0 = Date.now();
        tick.current = setInterval(() => {
          const s = Math.floor((Date.now() - t0) / 1000);
          setSeconds(s);
          if (s >= MAX_SECONDS) stop();
        }, 250);
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        setError(
          name === "NotAllowedError"
            ? "Chưa cho phép dùng micro. Trên iPhone: Cài đặt → Safari → Micrô → Cho phép, rồi tải lại trang."
            : "Không bật được micro: " + (e instanceof Error ? e.message : String(e)),
        );
        setRecording(false);
      }
    },
    [stop],
  );

  return { recording, seconds, error, start, stop, supported: typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia };
}
