"use client";

import dynamic from "next/dynamic";

// App chạy hoàn toàn trên trình duyệt: cần localStorage, mic, loa và ngày giờ theo máy (giờ VN),
// nên không render trên server (server Vercel dùng giờ UTC).
const App = dynamic(() => import("@/components/App"), {
  ssr: false,
  loading: () => <p className="p-8 text-center">Đang tải…</p>,
});

export default function Page() {
  return <App />;
}
