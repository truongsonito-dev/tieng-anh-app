import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const head = Barlow_Condensed({ variable: "--font-head", subsets: ["latin", "vietnamese"], weight: ["600", "700"] });
const body = Be_Vietnam_Pro({ variable: "--font-body", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Tiếng Anh công trường",
  description: "Tự học nghe nói tiếng Anh mỗi ngày: thẻ từ, luyện nói, nghe chép, trò chuyện với gia sư AI.",
  appleWebApp: { capable: true, title: "Tiếng Anh", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0f3d6e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${head.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
