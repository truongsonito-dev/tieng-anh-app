"use client";

import { useEffect, useState } from "react";
import { PHASES, PLAN_DAYS, PLAN_START, TABS, type TabId } from "@/lib/data";
import { daysBetween, today } from "@/lib/date";
import { learnedCount, streak, studiedCount, useProgress } from "@/lib/progress";
import HomeTab from "@/components/HomeTab";
import VocabTab from "@/components/VocabTab";
import SpeakTab from "@/components/SpeakTab";
import DictationTab from "@/components/DictationTab";
import ChatTab from "@/components/ChatTab";
import SongTab from "@/components/SongTab";
import QuizTab from "@/components/QuizTab";

const ids = TABS.map((t) => t[0]);
const readHash = (): TabId => {
  const h = location.hash.slice(1) as TabId;
  return ids.includes(h) ? h : "hom-nay";
};

export default function App() {
  const prog = useProgress();
  const [tab, setTab] = useState<TabId>(readHash);
  const [slow, setSlow] = useState(false);
  const day = Math.max(1, Math.min(PLAN_DAYS, daysBetween(PLAN_START, today()) + 1));

  useEffect(() => {
    const read = () => setTab(readHash());
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const phase = PHASES[Math.min(5, Math.floor((day - 1) / 30))];
  const chip = "rounded-full bg-white/12 px-3 py-1 text-sm whitespace-nowrap";

  return (
    <>
      <header className="blueprint px-[max(5vw,16px)] pt-6 text-white">
        <div className="mx-auto max-w-[860px]">
          <h1 className="text-[clamp(32px,6vw,48px)]">Tiếng Anh công trường</h1>
          <p className="mt-1.5 mb-4 text-[#cfe2f7]">
            {phase[0]} · {phase[1]}
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            <span className={chip}>
              Ngày <b className="text-yel">{day}</b>/{PLAN_DAYS}
            </span>
            <span className={chip}>
              Chuỗi <b className="text-yel">{streak(prog.p)}</b> ngày
            </span>
            <span className={chip}>
              Đã học <b className="text-yel">{studiedCount(prog.p)}</b> · thuộc chắc <b className="text-yel">{learnedCount(prog.p)}</b>
            </span>
            <button type="button" onClick={() => setSlow(!slow)} className={chip + " cursor-pointer border border-white/40"}>
              Tốc độ đọc: {slow ? "chậm" : "thường"}
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto">
            {TABS.map(([id, label]) => (
              <a
                key={id}
                href={"#" + id}
                className={`flex-none border-b-4 px-3.5 py-3 font-semibold whitespace-nowrap ${tab === id ? "border-yel text-white" : "border-transparent text-[#cfe2f7]"}`}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main className="px-[max(5vw,16px)] pt-6 pb-12">
        <div className="mx-auto max-w-[860px]">
          {tab === "hom-nay" && <HomeTab p={prog.p} day={day} synced={prog.synced} />}
          {tab === "the-tu" && <VocabTab p={prog.p} setBox={prog.setBox} setMine={prog.setMine} setCfg={prog.setCfg} slow={slow} />}
          {tab === "luyen-noi" && <SpeakTab bump={prog.bump} slow={slow} />}
          {tab === "nghe-chep" && <DictationTab bump={prog.bump} slow={slow} />}
          {tab === "kiem-tra" && <QuizTab p={prog.p} setBox={prog.setBox} slow={slow} />}
          {tab === "bai-hat" && <SongTab songs={prog.p.songs ?? []} setSongs={prog.setSongs} bump={prog.bump} />}
          {tab === "tro-chuyen" && <ChatTab bump={prog.bump} slow={slow} />}
        </div>
      </main>
    </>
  );
}
