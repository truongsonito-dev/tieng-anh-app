"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { addDays, today } from "./date";
import type { GoalKey, Word } from "./data";

export type Box = { b: number; n: string; f?: string }; // b: hộp Leitner 0–5, n: ngày ôn tiếp theo, f: ngày học lần đầu
export type DayLog = Record<GoalKey, number>;
export type Song = { id: string; title: string; artist: string; link: string; lyrics: string; best?: number };
export type Cfg = { newPerDay?: number };
export type Progress = { box: Record<string, Box>; log: Record<string, DayLog>; songs?: Song[]; mine?: Word[]; cfg?: Cfg };

export const DEFAULT_NEW_PER_DAY = 10;

const KEY = "tacv1";
const EMPTY_DAY: DayLog = { v: 0, s: 0, d: 0, c: 0 };

function load(): Progress {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      const o = JSON.parse(s);
      return { box: o.box ?? {}, log: o.log ?? {}, songs: o.songs ?? [], mine: o.mine ?? [], cfg: o.cfg ?? {} };
    }
  } catch {}
  return { box: {}, log: {} };
}

/** Gộp 2 bản tiến độ (máy này + server): lấy bản tiến xa hơn. */
function merge(a: Progress, b: Progress): Progress {
  const box = { ...a.box };
  for (const [k, v] of Object.entries(b.box ?? {})) if (!box[k] || v.n > box[k].n) box[k] = v;
  const log = { ...a.log };
  for (const [k, v] of Object.entries(b.log ?? {})) {
    const m = log[k] ?? EMPTY_DAY;
    log[k] = { v: Math.max(m.v, v.v || 0), s: Math.max(m.s, v.s || 0), d: Math.max(m.d, v.d || 0), c: Math.max(m.c, v.c || 0) };
  }
  // Bài hát: gộp theo id, bản ở máy này ưu tiên
  const songs = [...(a.songs ?? [])];
  for (const sg of b.songs ?? []) if (!songs.some((x) => x.id === sg.id)) songs.push(sg);
  // Từ của tôi: gộp theo id
  const mine = [...(a.mine ?? [])];
  for (const w of b.mine ?? []) if (!mine.some((x) => x.id === w.id)) mine.push(w);
  return { box, log, songs, mine, cfg: { ...(b.cfg ?? {}), ...(a.cfg ?? {}) } };
}

export function useProgress() {
  const [p, setP] = useState<Progress>(load);
  const [synced, setSynced] = useState<"local" | "cloud">("local");
  const cloud = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/progress")
      .then((r) => (r.ok ? r.json() : null))
      .then((o) => {
        if (!o?.enabled) return;
        cloud.current = true;
        setSynced("cloud");
        if (o.data) setP((cur) => merge(cur, o.data));
      })
      .catch(() => {});
  }, []);

  // Lưu mỗi khi thay đổi
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
    if (!cloud.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      fetch("/api/progress", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(p) }).catch(() => {});
    }, 1500);
  }, [p]);

  const bump = useCallback((k: GoalKey) => {
    const t = today();
    setP((cur) => {
      const day = cur.log[t] ?? EMPTY_DAY;
      return { ...cur, log: { ...cur.log, [t]: { ...day, [k]: day[k] + 1 } } };
    });
  }, []);

  const setBox = useCallback((id: string, remembered: boolean) => {
    const IV = [0, 1, 3, 7, 14, 30];
    const t = today();
    setP((cur) => {
      const old = cur.box[id]?.b ?? 0;
      const b = remembered ? Math.min(5, old + 1) : 0;
      const day = cur.log[t] ?? EMPTY_DAY;
      return {
        ...cur,
        box: { ...cur.box, [id]: { b, n: addDays(t, remembered ? IV[b] || 1 : 0), f: cur.box[id]?.f ?? (cur.box[id] ? undefined : t) } },
        log: { ...cur.log, [t]: { ...day, v: day.v + 1 } },
      };
    });
  }, []);

  const setSongs = useCallback((f: (s: Song[]) => Song[]) => {
    setP((cur) => ({ ...cur, songs: f(cur.songs ?? []) }));
  }, []);

  const setMine = useCallback((f: (m: Word[]) => Word[]) => {
    setP((cur) => ({ ...cur, mine: f(cur.mine ?? []) }));
  }, []);

  const setCfg = useCallback((c: Cfg) => {
    setP((cur) => ({ ...cur, cfg: { ...(cur.cfg ?? {}), ...c } }));
  }, []);

  return { p, bump, setBox, setSongs, setMine, setCfg, synced };
}

export function dayLog(p: Progress, d: string): DayLog {
  return p.log[d] ?? EMPTY_DAY;
}

export function isActive(p: Progress, d: string) {
  const l = p.log[d];
  return !!l && l.v + l.s + l.d + l.c > 0;
}

export function streak(p: Progress) {
  let d = isActive(p, today()) ? today() : addDays(today(), -1);
  let n = 0;
  while (isActive(p, d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const learnedCount = (p: Progress, ids?: string[]) =>
  Object.entries(p.box).filter(([k, v]) => v.b >= 2 && (!ids || ids.includes(k))).length;

/** Số thẻ đã bấm "Nhớ rồi" ít nhất 1 lần (đã học). */
export const studiedCount = (p: Progress, ids?: string[]) =>
  Object.entries(p.box).filter(([k, v]) => v.b >= 1 && (!ids || ids.includes(k))).length;

/** Số thẻ học lần đầu trong ngày hôm nay. */
// (không tính "Từ của tôi", id bắt đầu bằng "u")
export const newToday = (p: Progress) => Object.entries(p.box).filter(([k, v]) => v.f === today() && !k.startsWith("u")).length;
