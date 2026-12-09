import { createClient } from "@supabase/supabase-js";

// Lưu tiến độ lên Supabase (không bắt buộc). Nếu chưa cấu hình, app chỉ lưu trong trình duyệt.
// Khóa service_role chỉ nằm trên server, không bao giờ gửi xuống trình duyệt.

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ID = process.env.PROGRESS_ID || "son";

function db() {
  if (!URL || !KEY) return null;
  return createClient(URL, KEY, { auth: { persistSession: false } });
}

export async function GET() {
  const c = db();
  if (!c) return Response.json({ enabled: false });
  const { data, error } = await c.from("english_progress").select("data").eq("id", ID).maybeSingle();
  if (error) return Response.json({ enabled: false, error: error.message }, { status: 500 });
  return Response.json({ enabled: true, data: data?.data ?? null });
}

export async function PUT(req: Request) {
  const c = db();
  if (!c) return Response.json({ enabled: false });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !("box" in body) || !("log" in body)) {
    return Response.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const { error } = await c
    .from("english_progress")
    .upsert({ id: ID, data: body, updated_at: new Date().toISOString() });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
