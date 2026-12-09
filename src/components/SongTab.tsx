"use client";

import { useMemo, useState } from "react";
import type { GoalKey } from "@/lib/data";
import type { Song } from "@/lib/progress";

/* ---------- Link Spotify / YouTube -> trình phát nhúng ---------- */

export function embedUrl(link: string): { src: string; kind: "spotify" | "youtube" } | null {
  let u: URL;
  try {
    u = new URL(link.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  if (host === "open.spotify.com") {
    const m = u.pathname.match(/\/(track|album|playlist)\/([A-Za-z0-9]+)/);
    if (m) return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, kind: "spotify" };
  }
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    if (/^[\w-]{6,}$/.test(id)) return { src: `https://www.youtube.com/embed/${id}`, kind: "youtube" };
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed)\/([\w-]+)/)?.[1];
    if (id && /^[\w-]{6,}$/.test(id)) return { src: `https://www.youtube.com/embed/${id}`, kind: "youtube" };
  }
  return null;
}

/* ---------- Tạo bài điền từ ---------- */

const LEVELS = [
  { k: "de", label: "Dễ", ratio: 0.12 },
  { k: "vua", label: "Vừa", ratio: 0.25 },
  { k: "kho", label: "Khó", ratio: 0.45 },
] as const;
type Level = (typeof LEVELS)[number]["k"];

// Số ngẫu nhiên cố định theo chuỗi: cùng bài + cùng mức luôn ẩn cùng các từ.
function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

// Từ quá phổ biến, ẩn đi ít giá trị học -> không ẩn
const SKIP = new Set("the and you are was were for but not all can with that this have has had our your his her she they them its it's i'm you're don't can't won't from into out who what when how why then there here been will just".split(" "));

const clean = (w: string) => w.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, "");

type Tok = { text: string; blank?: { id: string; answer: string; pre: string; post: string } };

function buildCloze(song: Song, level: Level): Tok[][] {
  const ratio = LEVELS.find((l) => l.k === level)!.ratio;
  return song.lyrics
    .replace(/\r/g, "")
    .split("\n")
    .map((line, li) => {
      if (/^\s*[\[(]/.test(line)) return [{ text: line }]; // [Chorus], (x2)...
      return line.split(/(\s+)/).map((part, wi) => {
        const m = part.match(/^([^A-Za-z0-9']*)([A-Za-z0-9'’]+)([^A-Za-z0-9']*)$/);
        if (!m || clean(m[2]).length < 3 || SKIP.has(clean(m[2]))) return { text: part };
        if (rand(`${song.id}|${level}|${li}|${wi}`) >= ratio) return { text: part };
        return { text: part, blank: { id: `${li}-${wi}`, answer: m[2], pre: m[1], post: m[3] } };
      });
    });
}

/* ---------- Giao diện ---------- */

type Props = { songs: Song[]; setSongs: (f: (s: Song[]) => Song[]) => void; bump: (k: GoalKey) => void };

export default function SongTab({ songs, setSongs, bump }: Props) {
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const sel = songs.find((s) => s.id === selId) ?? null;

  if (adding) return <AddForm onCancel={() => setAdding(false)} onSave={(s) => { setSongs((all) => [s, ...all]); setAdding(false); setSelId(s.id); }} />;
  if (sel)
    return (
      <Practice
        key={sel.id}
        song={sel}
        onBack={() => setSelId(null)}
        onDelete={() => {
          setSongs((all) => all.filter((x) => x.id !== sel.id));
          setSelId(null);
        }}
        onScore={(pct) => setSongs((all) => all.map((x) => (x.id === sel.id ? { ...x, best: Math.max(x.best ?? 0, pct) } : x)))}
        bump={bump}
      />
    );

  return (
    <section>
      <div className="card">
        <h2 className="text-3xl">Học qua bài hát</h2>
        <p className="mt-2">
          Dán lời bài hát anh thích kèm link Spotify hoặc YouTube. App phát nhạc ngay trong trang và ẩn bớt từ để anh vừa nghe vừa điền.
        </p>
        <p className="mut mt-2">
          Lấy lời ở Spotify (mục Lời bài hát), Apple Music hoặc Musixmatch. Lời chỉ lưu trong tài khoản của anh để tự học.
        </p>
        <button type="button" className="btn btn-y mt-4" onClick={() => setAdding(true)}>
          + Thêm bài hát
        </button>
      </div>

      {songs.length === 0 ? (
        <p className="mut">Chưa có bài nào. Gợi ý: chọn bài chậm, lời rõ, anh đã quen giai điệu.</p>
      ) : (
        songs.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelId(s.id)}
            className="card flex w-full cursor-pointer items-center justify-between gap-3 text-left"
          >
            <span>
              <b className="block text-lg">{s.title}</b>
              <span className="mut">{s.artist || "Không rõ ca sĩ"}</span>
            </span>
            <span className="mut whitespace-nowrap">{s.best ? `Cao nhất ${s.best}%` : "Chưa làm"}</span>
          </button>
        ))
      )}
    </section>
  );
}

function AddForm({ onSave, onCancel }: { onSave: (s: Song) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [link, setLink] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [err, setErr] = useState("");

  const save = () => {
    if (!title.trim()) return setErr("Anh nhập tên bài hát.");
    if (lyrics.trim().split(/\s+/).length < 20) return setErr("Lời bài hát hơi ngắn, anh dán đầy đủ lời vào nhé.");
    if (lyrics.length > 20000) return setErr("Lời bài quá dài (tối đa 20.000 ký tự).");
    if (link.trim() && !embedUrl(link)) return setErr("Link chưa đúng. Dán link bài trên Spotify (open.spotify.com/track/...) hoặc YouTube.");
    onSave({ id: "s" + Date.now().toString(36), title: title.trim(), artist: artist.trim(), link: link.trim(), lyrics: lyrics.trim() });
  };

  const lab = "mut mt-3 block";
  return (
    <section className="card">
      <h2 className="text-3xl">Thêm bài hát</h2>
      <label className={lab} htmlFor="sgT">Tên bài</label>
      <input id="sgT" className="field mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
      <label className={lab} htmlFor="sgA">Ca sĩ</label>
      <input id="sgA" className="field mt-1" value={artist} onChange={(e) => setArtist(e.target.value)} />
      <label className={lab} htmlFor="sgL">Link Spotify hoặc YouTube (không bắt buộc)</label>
      <input
        id="sgL"
        className="field mt-1"
        inputMode="url"
        placeholder="https://open.spotify.com/track/..."
        value={link}
        onChange={(e) => setLink(e.target.value)}
      />
      <p className="mut mt-1">Trên Spotify: bấm ⋯ ở bài hát → Chia sẻ → Sao chép liên kết bài hát.</p>
      <label className={lab} htmlFor="sgY">Lời bài hát (tiếng Anh)</label>
      <textarea id="sgY" rows={10} className="field mt-1" value={lyrics} onChange={(e) => setLyrics(e.target.value)} />
      {err && <p className="mt-2 text-bad">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-y" onClick={save}>
          Lưu bài
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </section>
  );
}

function Practice({
  song,
  onBack,
  onDelete,
  onScore,
  bump,
}: {
  song: Song;
  onBack: () => void;
  onDelete: () => void;
  onScore: (pct: number) => void;
  bump: (k: GoalKey) => void;
}) {
  const [level, setLevel] = useState<Level>("de");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [counted, setCounted] = useState(false);

  const lines = useMemo(() => buildCloze(song, level), [song, level]);
  const blanks = lines.flat().filter((t) => t.blank).map((t) => t.blank!);
  const ok = (id: string, answer: string) => clean(vals[id] ?? "") === clean(answer);
  const right = blanks.filter((b) => ok(b.id, b.answer)).length;
  const player = song.link ? embedUrl(song.link) : null;

  const reset = (lv: Level = level) => {
    setLevel(lv);
    setVals({});
    setChecked(false);
    setReveal(false);
  };

  const check = () => {
    setChecked(true);
    const pct = blanks.length ? Math.round((right / blanks.length) * 100) : 0;
    onScore(pct);
    if (!counted) {
      setCounted(true);
      bump("d");
    }
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={onBack}>
          ← Danh sách bài
        </button>
      </div>

      <div className="card">
        <h2 className="text-3xl">{song.title}</h2>
        {song.artist && <p className="mut">{song.artist}</p>}

        {player && (
          <iframe
            title={"Phát " + song.title}
            src={player.src}
            className={`mt-4 w-full rounded-xl border-0 ${player.kind === "spotify" ? "h-[152px]" : "aspect-video"}`}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        )}

        {player && song.link.startsWith("https://") && (
          <div className="mt-3">
            <a href={song.link} target="_blank" rel="noopener noreferrer" className="btn btn-pri">
              {player.kind === "spotify" ? "Mở bằng Spotify (nghe cả bài)" : "Mở trên YouTube"}
            </a>
            {player.kind === "spotify" && (
              <p className="mut mt-2">
                Trình phát trong trang chỉ nghe được 30 giây. Bấm nút trên để phát cả bài bằng app Spotify, rồi quay lại đây điền từ, nhạc vẫn chạy nền.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mut">Mức:</span>
          {LEVELS.map((l) => (
            <button key={l.k} type="button" className={`btn btn-sm ${level === l.k ? "btn-on" : ""}`} onClick={() => reset(l.k)}>
              {l.label}
            </button>
          ))}
          <span className="mut">· {blanks.length} ô trống</span>
        </div>
      </div>

      <div className="card text-[17px] leading-[2.4]">
        {lines.map((line, li) => (
          <div key={li} className={line.length === 1 && !line[0].text.trim() ? "h-4" : ""}>
            {line.map((t, ti) =>
              t.blank ? (
                <span key={ti} className="whitespace-nowrap">
                  {t.blank.pre}
                  <input
                    aria-label="Từ còn thiếu"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    value={reveal ? t.blank.answer : (vals[t.blank.id] ?? "")}
                    readOnly={reveal}
                    onChange={(e) => {
                      setVals({ ...vals, [t.blank!.id]: e.target.value });
                      setChecked(false);
                    }}
                    style={{ width: `${Math.max(3, t.blank.answer.length) + 1.5}ch` }}
                    className={`mx-0.5 rounded-md border-b-2 bg-soft px-1 text-center text-base leading-tight outline-none focus:border-yel ${
                      reveal ? "border-blue font-semibold" : checked ? (ok(t.blank.id, t.blank.answer) ? "border-ok text-ok" : "border-bad text-bad") : "border-mut"
                    }`}
                  />
                  {t.blank.post}
                </span>
              ) : (
                <span key={ti}>{t.text}</span>
              ),
            )}
          </div>
        ))}
      </div>

      <div className="card">
        {checked && (
          <p className="head mb-3 text-4xl">
            {right}/{blanks.length} từ đúng
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-y" onClick={check}>
            Kiểm tra
          </button>
          <button type="button" className="btn" onClick={() => setReveal(!reveal)}>
            {reveal ? "Ẩn đáp án" : "Xem đáp án"}
          </button>
          <button type="button" className="btn" onClick={() => reset()}>
            Làm lại
          </button>
        </div>
        <div className="mt-6 border-t border-line pt-4">
          {confirmDel ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span>Xóa bài này?</span>
              <button type="button" className="btn btn-live" onClick={onDelete}>
                Xóa
              </button>
              <button type="button" className="btn" onClick={() => setConfirmDel(false)}>
                Không
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => setConfirmDel(true)}>
              Xóa bài hát
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
