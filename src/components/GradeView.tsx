import { verdict, type Graded } from "@/lib/grade";

export default function GradeView({ g, heard, note }: { g: Graded; heard?: string; note?: string }) {
  return (
    <div className="mt-4">
      <p className="head text-5xl">{g.pct}%</p>
      <p className="mt-2 text-lg leading-relaxed">
        {g.words.map((x, i) => (
          <span key={i} className={x.ok === null ? "" : x.ok ? "w-ok" : "w-bad"}>
            {x.w}{" "}
          </span>
        ))}
      </p>
      {heard !== undefined && <p className="mut mt-1">Máy nghe được: “{heard}”</p>}
      {note && <p className="mut mt-1">{note}</p>}
      <p className="mt-2">{verdict(g.pct)}</p>
    </div>
  );
}
