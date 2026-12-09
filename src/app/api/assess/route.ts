// Chấm phát âm bằng Azure AI Speech (Pronunciation Assessment).
// Trình duyệt gửi file WAV 16 kHz + câu mẫu; server gọi Azure bằng key bí mật rồi trả điểm.
// Cần 2 biến môi trường: AZURE_SPEECH_KEY và AZURE_SPEECH_REGION (ví dụ southeastasia).

const KEY = process.env.AZURE_SPEECH_KEY;
const REGION = process.env.AZURE_SPEECH_REGION;
const MAX_BYTES = 1_500_000; // khoảng 45 giây âm thanh

export async function GET() {
  return Response.json({ enabled: !!(KEY && REGION) });
}

type Num = number | undefined;
type AzPA = { AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number; PronScore?: number; ErrorType?: string };
type AzPhoneme = { Phoneme?: string; AccuracyScore?: number; PronunciationAssessment?: AzPA };
type AzWord = { Word?: string; AccuracyScore?: number; ErrorType?: string; PronunciationAssessment?: AzPA; Phonemes?: AzPhoneme[] };
type AzNBest = AzPA & { Display?: string; PronunciationAssessment?: AzPA; Words?: AzWord[] };
type AzResp = { RecognitionStatus?: string; DisplayText?: string; NBest?: AzNBest[] };

const round = (n: Num) => (typeof n === "number" ? Math.round(n) : null);

export async function POST(req: Request) {
  if (!KEY || !REGION) {
    return Response.json({ error: "Chưa cấu hình AZURE_SPEECH_KEY / AZURE_SPEECH_REGION trên server." }, { status: 500 });
  }
  const text = (new URL(req.url).searchParams.get("text") ?? "").trim().slice(0, 300);
  if (!text) return Response.json({ error: "Thiếu câu mẫu" }, { status: 400 });

  const audio = await req.arrayBuffer();
  if (audio.byteLength < 1000) return Response.json({ error: "Đoạn ghi âm quá ngắn." }, { status: 400 });
  if (audio.byteLength > MAX_BYTES) return Response.json({ error: "Đoạn ghi âm quá dài, anh đọc từng câu thôi nhé." }, { status: 400 });

  const config = {
    ReferenceText: text,
    GradingSystem: "HundredMark",
    Granularity: "Phoneme",
    Dimension: "Comprehensive",
    EnableMiscue: true,
    PhonemeAlphabet: "IPA",
  };
  const url = `https://${encodeURIComponent(REGION)}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`;

  let data: AzResp;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": KEY,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        "Pronunciation-Assessment": Buffer.from(JSON.stringify(config), "utf8").toString("base64"),
        Accept: "application/json",
      },
      body: audio,
    });
    if (r.status === 401 || r.status === 403) return Response.json({ error: "Key Azure sai hoặc sai vùng (region)." }, { status: 500 });
    if (r.status === 429) return Response.json({ error: "Hết lượt miễn phí tạm thời, đợi chút rồi thử lại." }, { status: 429 });
    if (!r.ok) return Response.json({ error: "Azure lỗi (" + r.status + "), thử lại sau." }, { status: 502 });
    data = (await r.json()) as AzResp;
  } catch {
    return Response.json({ error: "Không kết nối được Azure." }, { status: 502 });
  }

  const nb = data.NBest?.[0];
  if (data.RecognitionStatus !== "Success" || !nb) {
    return Response.json({ error: "Máy chưa nghe rõ, anh đọc to và gần micro hơn nhé." }, { status: 422 });
  }
  const pa = nb.PronunciationAssessment ?? nb;
  return Response.json({
    heard: nb.Display ?? data.DisplayText ?? "",
    scores: {
      pron: round(pa.PronScore),
      accuracy: round(pa.AccuracyScore),
      fluency: round(pa.FluencyScore),
      completeness: round(pa.CompletenessScore),
    },
    words: (nb.Words ?? []).map((w) => {
      const wp = w.PronunciationAssessment ?? w;
      return {
        word: String(w.Word ?? ""),
        score: round(wp.AccuracyScore),
        error: String(wp.ErrorType ?? "None"),
        phonemes: (w.Phonemes ?? []).map((p) => ({
          p: String(p.Phoneme ?? ""),
          score: round((p.PronunciationAssessment ?? p).AccuracyScore),
        })),
      };
    }),
  });
}
