import { NextResponse, type NextRequest } from "next/server";

// Khóa app bằng mật khẩu (HTTP Basic Auth) để người lạ không dùng AI tốn tiền của anh.
// Đặt APP_PASSWORD trên Vercel. Tên đăng nhập gõ gì cũng được, chỉ cần đúng mật khẩu.
// Bỏ trống APP_PASSWORD thì app mở tự do (chỉ nên dùng khi chạy trên máy).

export function proxy(req: NextRequest) {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return NextResponse.next();

  const auth = req.headers.get("authorization") ?? "";
  if (auth.startsWith("Basic ")) {
    try {
      const decoded = atob(auth.slice(6));
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (given === pass) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Cần mật khẩu", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Tieng Anh cong truong", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|manifest.webmanifest).*)"],
};
