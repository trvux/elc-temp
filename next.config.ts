import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  staticPageGenerationTimeout: 300,
  output: "standalone",
  // IP máy dev trong mạng LAN, để mở thử trên điện thoại (chỉ khi dev).
  allowedDevOrigins: ["192.168.1.238", "192.168.1.11", "127.0.0.1"],
  // Tắt nút báo của Next (chỉ khi dev): góc trái đè khối user của Sidebar, góc phải đè
  // nút Lưu của Sheet/Drawer chi tiết. Lỗi build/runtime vẫn hiện overlay như thường.
  devIndicators: false,
  images: {
    qualities: [75, 90],
    // Fewer srcset candidates per <Image>: the default 8 deviceSizes + 7 imageSizes
    // made each tag ~2.5KB, which pushed the homepage's content-to-markup ratio
    // under the 5% is-agentic threshold (raw HTML and RSC payload both carry it).
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [64, 128, 256],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.dienmayelc.com.vn",
      },
      {
        // Cloudflare R2 public bucket — images uploaded/migrated after the
        // Supabase Storage cutover (see cmd/migrate-images in elc-go) live
        // here now.
        protocol: "https",
        hostname: "pub-d68f2955d9cf48a697d203e342f5ac2b.r2.dev",
      },
    ],
    localPatterns: [
      {
        pathname: "/images/**",
      },
    ],
  },
  experimental: {
    cpus: 2,
    staticGenerationMinPagesPerWorker: 150,
    staticGenerationMaxConcurrency: 2,
    // Defensive backstop above Next's 1MB default — every image upload
    // Server Action (admin's ImageUpload, the lead form's AttachmentStep)
    // already compresses client-side via convertToWebP before this point,
    // but a large/detailed photo can still land in the low single-digit
    // MB range after compression (user hit the 1MB default directly,
    // 2026-09-06). Client-side compression is still the primary fix — this
    // just keeps a compressed-but-still-a-few-MB upload from hard-failing.
    serverActions: {
      bodySizeLimit: "4mb",
    },
    staleTimes: {
      // Next.js enforces a hard floor of 30s on `static` — 0 is rejected as
      // an invalid config value, so this is the closest to "off" possible.
      dynamic: 0,
      static: 30,
    },
    optimizePackageImports: [
      "@phosphor-icons/react",
      "@tabler/icons-react",
      "@fortawesome/react-fontawesome",
      "@fortawesome/free-solid-svg-icons",
    ],
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
