import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import { OfflineBanner } from "@/components/patterns/offline-banner"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-mono",
  preload: false, // chỉ dùng cho nhãn/số liệu, không cần nạp sớm
})

// v2 chưa chạy thật: không cho lập chỉ mục. Gỡ dòng này khi đổi app (#121).
export const metadata: Metadata = {
  title: { default: "ELC", template: "%s · ELC" },  // mọi trang phải có <title> (WCAG 2.4.2)
  robots: { index: false, follow: false },
}

// theme-color phải là giá trị tĩnh; scripts/check-design.mjs kiểm nó khớp --paper trong globals.css.
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#10120f" }],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geist.variable)}
    >
      <body>
        <ThemeProvider><OfflineBanner />{children}<Toaster /></ThemeProvider>
      </body>
    </html>
  )
}
