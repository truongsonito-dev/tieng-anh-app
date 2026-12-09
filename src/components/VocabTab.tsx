"use client";

import { useMemo, useState } from "react";
import { COLLOCS, DECKS, TOPICS, WORDS, type Deck, type Topic, type Word } from "@/lib/data";
import { today } from "@/lib/date";
import { DEFAULT_NEW_PER_DAY, learnedCount, newToday, studiedCount, type Cfg, type Progress } from "@/lib/progress";
import { say } from "@/lib/speech";
import { Speaker } from "./icons";

type Props = {
  p: Progress;
  setBox: (id: string, ok: boolean) => void;
  setMine: (f: (m: Word[]) => Word[]) => void;
  setCfg: (c: Cfg) => void;
  slow: boolean;
};

const PER_DAY = [5, 10, 15, 20];

export default function VocabTab({ p, setBox, setMine, setCfg, slow }: Props) {
  const [deck, setDeck] = useState<Deck>("word");
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [flipped, setFlipped] = useState(false);
  const [curId, setCurId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const mine = useMemo(() => p.mine ?? [], [p.mine]);
  const deckWords = deck === "word" ? WORDS : deck === "colloc" ? COLLOCS : mine;
  const words = useMemo(() => deckWords.filter((w) => topic === "all" || w.t === topic), [deckWords, topic]);
  const topicList = (Object.entries(TOPICS) as [Topic, string][]).filter(([k]) => deck !== "mine" && deckWords.some((w) => w.t === k));
  const unit = deck === "word" ? "từ" : deck === "colloc" ? "cụm" : "từ";

  // Giới hạn từ mới mỗi ngày (không áp dụng cho "Của tôi" – anh tự thêm thì học luôn)
  const perDay = p.cfg?.newPerDay ?? DEFAULT_NEW_PER_DAY;
  const newLeft = Math.max(0, perDay - newToday(p));
  const t = today();
  const due = words.filter((w) => p.box[w.id] && p.box[w.id].n <= t);
  const fresh = words.filter((w) => !p.box[w.id]);
  const queue = [...due, ...(deck === "mine" ? fresh : fresh.slice(0, newLeft))];
  const w = queue.find((x) => x.id === curId) ?? queue[0];

  const reset = () => {
    setCurId(null);
    setFlipped(false);
  };

  const answer = (ok: boolean) => {
    if (!w) return;
    setBox(w.id, ok);
    setFlipped(false);
    const rest = queue.filter((x) => x.id !== w.id);
    setCurId(ok ? (rest[0]?.id ?? null) : (rest[0]?.id ?? w.id));
  };

  return (
    <section>
      <div className="mb-2 flex flex-wrap gap-2">
        {DECKS.map(([k, v]) => (
          <button
            key={k}
            type="button"
            className={`btn ${deck === k ? "btn-y" : ""}`}
            onClick={() => {
              setDeck(k);
              setTopic("all");
              reset();
            }}
          >
            {v}
            {k === "mine" && mine.length ? ` (${mine.length})` : ""}
          </button>
        ))}
      </div>
      {topicList.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {([["all", "Tất cả"], ...topicList] as [Topic | "all", string][]).map(([k, v]) => (
            <button
              key={k}
              type="button"
              className={`btn btn-sm ${topic === k ? "btn-on" : ""}`}
              onClick={() => {
                setTopic(k);
                reset();
              }}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {deck === "mine" && (
        <div className="card">
          {adding ? (
            <AddMine
              onCancel={() => setAdding(false)}
              onSave={(nw) => {
                setMine((m) => [nw, ...m]);
                setAdding(false);
                reset();
              }}
              exists={(en) => [...WORDS, ...COLLOCS, ...mine].some((x) => x.en.toLowerCase() === en.toLowerCase())}
            />
          ) : (
            <>
              <p>Gặp từ mới trên bản vẽ, trong email hay lúc nói chuyện? Thêm vào đây để ôn như thẻ thường.</p>
              <button type="button" className="btn btn-y mt-3" onClick={() => setAdding(true)}>
                + Thêm từ của tôi
              </button>
            </>
          )}
        </div>
      )}

      <div className="card">
        {!w ? (
          deck === "mine" && mine.length === 0 ? (
            <p className="mut">Chưa có từ nào. Bấm “+ Thêm từ của tôi” ở trên.</p>
          ) : (
            <>
              <h2 className="text-3xl">Xong thẻ hôm nay</h2>
              <p className="mt-2">
                {fresh.length > 0 && newLeft === 0 && deck !== "mine"
                  ? `Hôm nay anh đã học đủ ${perDay} từ mới. Từ mới tiếp theo sẽ mở vào ngày mai. `
                  : "Các từ đã ôn sẽ quay lại đúng ngày cần nhắc. "}
                Chuyển sang{" "}
                <a className="underline" href="#kiem-tra">
                  Kiểm tra
                </a>{" "}
                hoặc{" "}
                <a className="underline" href="#luyen-noi">
                  Luyện nói
                </a>{" "}
                nhé.
              </p>
            </>
          )
        ) : (
          <>
            <span className="rounded-md bg-soft px-2 py-0.5 text-[13px]">{p.box[w.id] ? "Ôn lại" : "Từ mới"} · {TOPICS[w.t]}</span>
            <p className="head mt-3.5 mb-1 text-[clamp(36px,7vw,52px)]">{w.en}</p>
            {w.ipa ? <p className="text-[17px] text-mut">{w.ipa}</p> : <p className="text-[17px] text-mut">{deck === "colloc" ? "Cụm từ đi kèm" : " "}</p>}
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-pri" onClick={() => say(w.en, slow)}>
                <Speaker /> Nghe
              </button>
              {!flipped && (
                <button
                  type="button"
                  className="btn btn-y"
                  onClick={() => {
                    setFlipped(true);
                    say(w.en, slow);
                  }}
                >
                  Lật thẻ
                </button>
              )}
            </div>
            {flipped && (
              <div className="mt-4 border-t-2 border-dashed border-line pt-4">
                <p className="text-xl font-semibold">{w.vi}</p>
                {w.ex && (
                  <p className="mt-2 flex flex-wrap items-center gap-2">
                    {w.ex}
                    <button type="button" className="btn btn-sm" onClick={() => say(w.ex, slow)} aria-label="Nghe câu ví dụ">
                      <Speaker />
                    </button>
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button type="button" className="btn" onClick={() => answer(false)}>
                    Chưa nhớ
                  </button>
                  <button type="button" className="btn btn-y" onClick={() => answer(true)}>
                    Nhớ rồi
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <p className="mut">
        Đã học {studiedCount(p, words.map((x) => x.id))}/{words.length} {unit} · thuộc chắc {learnedCount(p, words.map((x) => x.id))} · còn {queue.length} thẻ hôm
        nay
        {deck !== "mine" && ` (${due.length} ôn lại, ${Math.min(fresh.length, newLeft)} mới)`}
        <br />
        “Thuộc chắc” là thẻ anh nhớ được ở 2 lần ôn khác ngày.
      </p>

      {deck !== "mine" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mut">Từ mới mỗi ngày:</span>
          {PER_DAY.map((n) => (
            <button key={n} type="button" className={`btn btn-sm ${perDay === n ? "btn-on" : ""}`} onClick={() => setCfg({ newPerDay: n })}>
              {n}
            </button>
          ))}
        </div>
      )}

      {deck === "mine" && mine.length > 0 && (
        <div className="card mt-4">
          <h2 className="mb-2 text-2xl">Danh sách từ của tôi</h2>
          {mine.map((m) => (
            <MineRow key={m.id} w={m} slow={slow} onDelete={() => setMine((all) => all.filter((x) => x.id !== m.id))} />
          ))}
        </div>
      )}
    </section>
  );
}

function MineRow({ w, slow, onDelete }: { w: Word; slow: boolean; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line py-2.5 last:border-0">
      <b className="text-lg">{w.en}</b>
      <button type="button" className="btn btn-sm" onClick={() => say(w.en, slow)} aria-label={"Nghe " + w.en}>
        <Speaker />
      </button>
      <span className="min-w-0 flex-1">{w.vi}</span>
      {confirm ? (
        <>
          <button type="button" className="btn btn-sm btn-live" onClick={onDelete}>
            Xóa
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setConfirm(false)}>
            Không
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-sm" onClick={() => setConfirm(true)}>
          Xóa
        </button>
      )}
    </div>
  );
}

function AddMine({ onSave, onCancel, exists }: { onSave: (w: Word) => void; onCancel: () => void; exists: (en: string) => boolean }) {
  const [en, setEn] = useState("");
  const [vi, setVi] = useState("");
  const [ipa, setIpa] = useState("");
  const [ex, setEx] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const aiFill = async () => {
    if (!en.trim()) return setMsg("Anh gõ từ tiếng Anh trước.");
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/word", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ en, vi }),
      });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error || "Lỗi");
      setEn(o.en || en);
      setVi(o.vi || vi);
      setIpa(o.ipa || "");
      setEx(o.ex || "");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "AI lỗi, anh tự điền nhé.");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const e = en.trim();
    if (!e) return setMsg("Anh gõ từ tiếng Anh.");
    if (!vi.trim()) return setMsg("Anh ghi nghĩa tiếng Việt, hoặc bấm “AI điền giúp”.");
    if (exists(e)) return setMsg("Từ này đã có trong app rồi.");
    onSave({ id: "u" + Date.now().toString(36), en: e, vi: vi.trim(), ipa: ipa.trim(), ex: ex.trim(), t: "mine" });
  };

  const lab = "mut mt-3 block";
  return (
    <div>
      <h2 className="text-2xl">Thêm từ của tôi</h2>
      <label className={lab} htmlFor="mEn">
        Từ / cụm từ tiếng Anh
      </label>
      <input id="mEn" className="field mt-1" autoCapitalize="off" autoCorrect="off" value={en} onChange={(e) => setEn(e.target.value)} />
      <label className={lab} htmlFor="mVi">
        Nghĩa tiếng Việt
      </label>
      <input id="mVi" className="field mt-1" value={vi} onChange={(e) => setVi(e.target.value)} />
      <button type="button" className="btn btn-pri mt-3" onClick={aiFill} disabled={busy}>
        {busy ? "AI đang điền…" : "AI điền giúp (nghĩa, phiên âm, ví dụ)"}
      </button>
      <label className={lab} htmlFor="mIpa">
        Phiên âm (không bắt buộc)
      </label>
      <input id="mIpa" className="field mt-1" value={ipa} onChange={(e) => setIpa(e.target.value)} />
      <label className={lab} htmlFor="mEx">
        Câu ví dụ (không bắt buộc)
      </label>
      <input id="mEx" className="field mt-1" value={ex} onChange={(e) => setEx(e.target.value)} />
      {msg && <p className="mt-2 text-bad">{msg}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-y" onClick={save}>
          Lưu từ
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </div>
  );
}
