import { S_TOPICS, type STopic } from "@/lib/data";

export type TopicSel = STopic | "all";

export default function TopicChips({ value, onChange }: { value: TopicSel; onChange: (t: TopicSel) => void }) {
  const items: [TopicSel, string][] = [["all", "Tất cả"], ...(Object.entries(S_TOPICS) as [STopic, string][])];
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {items.map(([k, v]) => (
        <button key={k} type="button" className={`btn btn-sm ${value === k ? "btn-on" : ""}`} onClick={() => onChange(k)}>
          {v}
        </button>
      ))}
    </div>
  );
}
