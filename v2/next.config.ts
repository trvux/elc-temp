import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // v2/ nằm trong repo của app cũ (có bun.lock và instrumentation.ts riêng ở thư mục cha).
  // Không ghim root thì Next coi thư mục cha là workspace root và nhặt nhầm instrumentation.ts của app cũ.
  turbopack: { root: import.meta.dirname },
}

export default nextConfig
