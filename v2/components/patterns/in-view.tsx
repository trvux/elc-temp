"use client"
// Bật hoạt ảnh khi phần tử vào khung nhìn (một lần). Dùng cho bản vẽ tự vẽ ra.
import { useEffect, useRef, type ReactNode } from "react"

export function InView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.in = ""; io.disconnect() } }, { threshold: 0, rootMargin: "0px 0px -10% 0px" }  /* threshold 0: phần tử cao hơn khung nhìn không bao giờ đạt 30% giao nhau */)
    io.observe(el); return () => io.disconnect()
  }, [])
  return <div ref={ref} className={className}>{children}</div>
}
