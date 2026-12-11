"use client"
// Header của trang có hero (rules/interaction-motion.md mục 2): ẩn ở màn đầu; khi đáy hero `[data-hero-section]` lên khỏi mép trên thì đặt data-shown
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
    const io = new IntersectionObserver(([e]) => bar.toggleAttribute("data-shown", !e.isIntersecting && e.boundingClientRect.bottom <= 0))
    io.observe(hero)
    return () => { io.disconnect(); bar.removeAttribute("data-shown") }
  }, [path])
  return <span ref={ref} hidden />
}
