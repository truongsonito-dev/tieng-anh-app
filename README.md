# Tiếng Anh công trường

App tự học nghe nói tiếng Anh theo kế hoạch 6 tháng (bắt đầu 03/12/2026).
Next.js 16 + TypeScript + Tailwind 4, AI dùng Claude, lưu tiến độ bằng Supabase (không bắt buộc).

## 5 phần chính

| Tab | Làm gì |
|---|---|
| Hôm nay | Việc trong ngày, chuỗi ngày học, lộ trình 6 tháng |
| Thẻ từ | 36 từ, ôn lặp lại ngắt quãng (1–3–7–14–30 ngày) |
| Luyện nói | Nghe câu mẫu → bấm Nói → chấm % từng chữ |
| Nghe chép | Nghe → gõ lại → kiểm tra |
| Trò chuyện AI | 5 tình huống nhập vai, AI sửa lỗi bằng tiếng Việt |

## Chạy trên máy

```bash
npm install
copy .env.example .env.local     # Windows (Mac/Linux: cp)
# mở .env.local, điền ANTHROPIC_API_KEY
npm run dev
```

Mở http://localhost:3000 bằng **Chrome hoặc Edge** (mic chấm phát âm chỉ chạy tốt trên 2 trình duyệt này).

## Đưa lên Vercel

1. Tạo repo GitHub rồi đẩy code lên:
   ```bash
   git init
   git add .
   git commit -m "Tieng Anh cong truong"
   git branch -M main
   git remote add origin https://github.com/<tai-khoan>/tieng-anh-app.git
   git push -u origin main
   ```
2. Vào https://vercel.com → **Add New → Project** → chọn repo vừa tạo → **Deploy**.
3. Vào **Settings → Environment Variables**, thêm:
   - `ANTHROPIC_API_KEY` (bắt buộc)
   - `APP_PASSWORD` (nên có: mở app sẽ hỏi mật khẩu, tên đăng nhập gõ gì cũng được)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (nếu muốn lưu tiến độ lên mạng)
4. **Deployments → Redeploy** để nhận biến mới.

Trên điện thoại: mở link → menu trình duyệt → **Thêm vào màn hình chính** để dùng như app.

## Lưu tiến độ lên Supabase (tùy chọn)

1. Tạo project mới trên https://supabase.com (hoặc dùng chung project của phần mềm quản lý công trình).
2. Mở **SQL Editor**, chạy nội dung file `supabase/schema.sql`.
3. Lấy **Project URL** và **service_role key** ở Project Settings → API, điền vào biến môi trường.

Không cấu hình thì tiến độ chỉ lưu trong trình duyệt đang dùng.

## Chấm phát âm bằng Azure (tùy chọn)

1. Tạo **Speech service** trên portal.azure.com, chọn gói **Free F0** (5 giờ âm thanh miễn phí mỗi tháng, hết thì tạm dừng, không tự trừ tiền).
2. Vào **Keys and Endpoint**, lấy **KEY 1** và **Location/Region**.
3. Thêm biến `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` vào `.env.local` và Vercel, rồi Redeploy.

Có Azure thì tab Luyện nói hiện nút **Ghi âm & chấm**: điểm phát âm, độ trôi chảy, điểm từng chữ và từng âm. Chạy được cả trên iPhone.

## Thêm nội dung

Mọi từ vựng, câu mẫu, tình huống AI, lộ trình nằm trong `src/lib/data.ts`.
Thêm từ mới thì **thêm vào cuối mảng** để tiến độ từ cũ không bị lệch.

## Cấu trúc

```
src/
  app/page.tsx              khung app + thanh tab
  app/api/chat/route.ts     gọi Claude (API key chỉ nằm trên server)
  app/api/progress/route.ts đọc/ghi tiến độ Supabase
  proxy.ts                  khóa app bằng APP_PASSWORD
  components/               5 tab
  lib/data.ts               nội dung học
  lib/speech.ts             đọc to + nghe mic (Web Speech API)
  lib/progress.ts           lưu tiến độ
  lib/grade.ts              chấm điểm câu nói / câu gõ
```

## Chi phí

- Vercel gói Hobby: miễn phí.
- Supabase gói Free: miễn phí.
- Claude API: trả theo lượt dùng, model Haiku rất rẻ. Nên đặt giới hạn chi tiêu hằng tháng trong console.anthropic.com → Billing.
