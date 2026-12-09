import type { MetadataRoute } from "next";

// Cho phép "Thêm vào màn hình chính" trên điện thoại để mở như app thật.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tiếng Anh công trường",
    short_name: "Tiếng Anh",
    start_url: "/",
    display: "standalone",
    background_color: "#0f3d6e",
    theme_color: "#0f3d6e",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
