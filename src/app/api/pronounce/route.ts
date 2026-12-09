import Anthropic from "@anthropic-ai/sdk";

// Gợi ý cách đọc: AI giải thích bằng tiếng Việt cách phát âm các chữ người học đọc chưa đúng.
// Đây là hướng dẫn dựa trên chữ, không phải chấm âm thanh thật.

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

type Tip = { word: string; ipa: string; tip: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Chưa cấu hình ANTHROPIC_API_KEY trên server." }, { status: 500 });
  }
  const body = (await req.json().catch(() => null)) as { sentence?: string; heard?: string; missed?: string[] } | null;
  const sentence = String(body?.sentence ?? "").slice(0, 300).trim();
  const heard = String(body?.heard ?? "").slice(0, 300).trim();
  const missed = (Array.isArray(body?.missed) ? body!.missed : [])
    .map((w) => String(w).replace(/[^A-Za-z'’-]/g, ""))
    .filter(Boolean)
    .slice(0, 8);
  if (!sentence) return Response.json({ error: "Thiếu câu mẫu" }, { status: 400 });

  const system = `You are a friendly English pronunciation coach for Son, a Vietnamese adult learner (beginner level).
Explain in Vietnamese, short and practical, using comparisons with Vietnamese sounds where helpful.
Watch for common Vietnamese-speaker problems: dropped ending sounds (/s/, /t/, /d/, /k/, /z/), "th" (/θ/, /ð/), /ʃ/ vs /s/, /r/ vs /z/, long vs short vowels, word stress, sentence stress and linking.
Return ONLY a JSON object, no other text:
{"tips":[{"word":"the word","ipa":"/IPA/","tip":"1-2 short sentences in Vietnamese: how to say it and what to avoid"}],"sentence":"1-2 short sentences in Vietnamese about stress, rhythm or linking for the whole sentence"}
Give one tip per word listed as missed (max 8). If no words are listed, pick the 2-3 hardest words in the sentence for a Vietnamese speaker.`;

  const user = `Target sentence: "${sentence}"
What the speech recognizer heard: "${heard || "(nothing)"}"
Words the learner got wrong: ${missed.length ? missed.join(", ") : "(none)"}`;

  try {
    const client = new Anthropic();
    const r = await client.messages.create({ model: MODEL, max_tokens: 700, system, messages: [{ role: "user", content: user }] });
    const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    let o: { tips?: Tip[]; sentence?: string };
    try {
      o = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "");
    } catch {
      return Response.json({ tips: [], sentence: text.trim() });
    }
    const tips = (Array.isArray(o.tips) ? o.tips : []).slice(0, 8).map((t) => ({
      word: String(t.word ?? ""),
      ipa: String(t.ipa ?? ""),
      tip: String(t.tip ?? ""),
    }));
    return Response.json({ tips, sentence: String(o.sentence ?? "") });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? (e.status ?? 500) : 500;
    return Response.json({ error: status === 429 ? "Đang quá nhiều lượt, đợi chút rồi thử lại." : "AI lỗi, thử lại sau." }, { status });
  }
}
