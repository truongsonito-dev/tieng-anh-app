import { GOALS, PHASES, type GoalKey } from "@/lib/data";
import { addDays, parseYmd, today } from "@/lib/date";
import { dayLog, isActive, type Progress } from "@/lib/progress";

export default function HomeTab({ p, day, synced }: { p: Progress; day: number; synced: "local" | "cloud" }) {
  const t = today();
  const l = dayLog(p, t);
  const pi = Math.min(5, Math.floor((day - 1) / 30));

  return (
    <section>
      <div className="card">
        <h2 className="text-3xl">Việc hôm nay</h2>
        <p className="mut">
          Ngày {day} của kế hoạch · {parseYmd(t).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" })}
        </p>
        {(Object.keys(GOALS) as GoalKey[]).map((k) => {
          const g = GOALS[k];
          const v = l[k];
          const done = v >= g.n;
          return (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-line py-3 last:border-0">
              <a href={"#" + g.tab} className="font-semibold underline">
                {g.label}
              </a>
              <span className="mut">
                {v}/{g.n}
                {done && " · xong"}
              </span>
              <div className="col-span-2 h-2 overflow-hidden rounded-full bg-soft">
                <i className={`block h-full rounded-full ${done ? "bg-ok" : "bg-yel"}`} style={{ width: Math.min(100, (v / g.n) * 100) + "%" }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2 className="mb-3 text-2xl">7 ngày gần nhất</h2>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[13px]">
          {[6, 5, 4, 3, 2, 1, 0].map((i) => {
            const d = addDays(t, -i);
            return (
              <div key={d}>
                <span className={`mb-1 block h-9 rounded-lg ${isActive(p, d) ? "bg-yel" : "bg-soft"}`} />
                {parseYmd(d).toLocaleDateString("vi-VN", { weekday: "short" })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 text-2xl">Lộ trình 6 tháng</h2>
        {PHASES.map((ph, i) => (
          <div key={i} className="flex justify-between gap-3 border-b border-line py-3 last:border-0">
            <span className={i === pi ? "font-semibold" : ""}>
              {ph[0]}: {ph[1]}
            </span>
            <span className="mut whitespace-nowrap">{i < pi ? "đã qua" : i === pi ? "đang học" : ""}</span>
          </div>
        ))}
        <p className="mut mt-2">
          {synced === "cloud" ? "Tiến độ được lưu trên Supabase, đổi máy vẫn còn." : "Tiến độ đang lưu trên trình duyệt này."}
        </p>
      </div>
    </section>
  );
}
