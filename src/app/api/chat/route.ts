import Anthropic from "@anthropic-ai/sdk";
import { SCENARIOS } from "@/lib/data";

// Gia sư AI: gọi Claude trên server để API key không lộ ra trình duyệt.

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Chưa cấu hình ANTHROPIC_API_KEY trên server." }, { status: 500 });
  }
  const body = (await req.json().catch(() => null)) as { scenario?: number; messages?: Msg[] } | null;
  const sc = SCENARIOS[body?.scenario ?? -1];
  const msgs = (body?.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-30)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!sc || !msgs.length || msgs[msgs.length - 1].role !== "user") {
    return Response.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const system = `You are an English speaking partner for Son, a Vietnamese house-building contractor (beginner to pre-intermediate level).
Role-play as ${sc.role}
Rules: stay in role; use simple English (A2-B1); reply in 1-3 short sentences; usually end with a question so the learner keeps talking.
Return ONLY a JSON object, no other text:
{"reply":"your in-role English reply","fix":"short explanation in Vietnamese of grammar or word mistakes in the learner's LAST message, or empty string if it was fine","better":"a more natural English version of the learner's last message, or empty string if already natural","hint":"one short English sentence the learner could say next"}`;

  // Claude cần tin nhắn đầu tiên là của user: thêm một câu mở đầu trước câu chào của AI.
  const messages: Msg[] = [{ role: "user", content: "Start the conversation." }, ...msgs];

  try {
    const client = new Anthropic();
    const r = await client.messages.create({ model: MODEL, max_tokens: 400, system, messages });
    const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    let o: { reply?: string; fix?: string; better?: string; hint?: string };
    try {
      o = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "");
    } catch {
      o = { reply: text };
    }
    return Response.json({
      reply: String(o.reply ?? "").trim() || "Sorry, can you say that again?",
      fix: String(o.fix ?? ""),
      better: String(o.better ?? ""),
      hint: String(o.hint ?? ""),
    });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status ?? 500 : 500;
    return Response.json({ error: status === 429 ? "Đang quá nhiều lượt, đợi chút rồi gửi lại." : "AI lỗi, thử lại sau." }, { status });
  }
}
