import Anthropic from "@anthropic-ai/sdk";

// "AI điền giúp": cho một từ / cụm từ tiếng Anh, trả nghĩa tiếng Việt, phiên âm và câu ví dụ đơn giản.

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Chưa cấu hình ANTHROPIC_API_KEY trên server." }, { status: 500 });
  }
  const body = (await req.json().catch(() => null)) as { en?: string; vi?: string } | null;
  const en = String(body?.en ?? "").replace(/[^\p{L}\p{N}' -]/gu, "").trim().slice(0, 60);
  const vi = String(body?.vi ?? "").trim().slice(0, 80);
  if (!en) return Response.json({ error: "Anh nhập từ tiếng Anh trước." }, { status: 400 });

  const system = `You help Son, a Vietnamese house-building contractor (beginner English learner), make flashcards.
Given an English word or phrase (and maybe his Vietnamese meaning), return ONLY a JSON object:
{"en":"the word/phrase, corrected spelling, lowercase unless a proper noun","vi":"short Vietnamese meaning (keep his meaning if given and correct)","ipa":"American IPA in slashes, or empty string for phrases longer than 2 words","ex":"one short, simple everyday example sentence (A2 level) that contains the exact word/phrase"}`;

  try {
    const client = new Anthropic();
    const r = await client.messages.create({
      model: MODEL,
      max_tokens: 250,
      system,
      messages: [{ role: "user", content: `Word: "${en}"${vi ? `\nHis meaning: "${vi}"` : ""}` }],
    });
    const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const o = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}") as Record<string, unknown>;
    return Response.json({
      en: String(o.en ?? en).slice(0, 60),
      vi: String(o.vi ?? vi).slice(0, 120),
      ipa: String(o.ipa ?? "").slice(0, 60),
      ex: String(o.ex ?? "").slice(0, 200),
    });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? (e.status ?? 500) : 500;
    return Response.json({ error: status === 429 ? "Đang quá nhiều lượt, đợi chút." : "AI lỗi, anh tự điền nhé." }, { status });
  }
}
