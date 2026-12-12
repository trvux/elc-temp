"use client"
// Header của trang có hero (rules/interaction-motion.md mục 2): ẩn ở màn đầu; khi đã cuộn quá nửa chiều cao hero `[data-hero-section]` thì đặt data-shown
// trên header để nó trượt xuống, cuộn ngược về thì gỡ. Không có hero trên trang thì header hiện luôn.
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

export function HeroWatch() {
  const ref = useRef<HTMLSpanElement>(null)
  const path = usePathname() // header ở layout thì chuyển trang phía client phải tìm lại hero của trang mới
  useEffect(() => {
    const bar = ref.current?.closest("[data-site-header]"), hero = document.querySelector("[data-hero-section]")
    if (!bar) return
    if (!hero) { bar.setAttribute("data-shown", ""); return () => bar.removeAttribute("data-shown") }
    // Đo ở /rex (390, 820, 1432): header trượt xuống ngay khi đã cuộn quá nửa chiều cao hero, không đợi hết hero.
    let frame = 0
    const update = () => { frame = 0; const r = hero.getBoundingClientRect(); bar.toggleAttribute("data-shown", -r.top > r.height * 0.5) }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); bar.removeAttribute("data-shown") }
  }, [path])
  return <span ref={ref} hidden />
}
