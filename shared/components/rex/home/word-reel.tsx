"use client";

import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";

// Ô 03 của hero (elc-temp#115): pane chữ "câu cố định + danh sách chữ chạy lên" học superlogical.com (pane "We are building the multiplexer for ...").
// Đo từ trang gốc (1420x840): câu 2 dòng màu sáng, chữ hiện tại màu cam, dưới là các chữ xám nhỏ dần, mờ dần, lệch phải dần; mỗi ~1,2 s trượt lên một dòng.
// Từ khoá lấy từ trang giới thiệu ELC (loại công trình ELC thi công). Người dùng giảm chuyển động: đứng yên ở từ đầu. Đọc màn hình: một câu đầy đủ, danh sách chạy ẩn.
const VISIBLE = 5;
const STEP_MS = 1300;
const HOLD_MS = 4200;

export function WordReel({ lead, words, cta, summary }: { lead: string; words: string[]; cta: { label: string; href: string }; summary: string }) {
  const [at, setAt] = useState(0);
  const [still, setStill] = useState(true);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const last = words.length - 1;

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Tự chạy: mỗi STEP_MS một dòng; tới từ cuối thì dừng HOLD_MS rồi quay lại từ đầu (như superlogical.com). Rê chuột vào thì tạm dừng.
  useEffect(() => {
    if (still || paused) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) setAt((v) => (v >= last ? 0 : v + 1));
    }, at >= last ? HOLD_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [at, still, paused, last]);

  // Cuộn chuột / vuốt lên xuống trên ô thì xoay danh sách (superlogical.com cho phép); hết đầu hoặc cuối thì trả cuộn về trang.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lock = 0;
    const onWheel = (e: WheelEvent) => {
      const next = at + (e.deltaY > 0 ? 1 : -1);
      if (next < 0 || next > last) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lock < 220) return;
      lock = now;
      setAt(next);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [at, last]);

  const rows = words.map((text, j) => ({ j, k: j - at, text })).filter((r) => r.k >= -1 && r.k <= VISIBLE);

  return (
    <section ref={ref} aria-label="03 hero · chữ chạy" className="word-reel min-w-0 rounded-[14px] bg-pane" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <h2 className="sr-only">{summary}</h2>
      <p aria-hidden className="word-reel__lead text-hero font-normal">{lead}</p>
      <div aria-hidden className="word-reel__list text-hero font-normal" style={{ height: `${VISIBLE * 1.15}em` }}>
        {rows.map((r) => (
          <span key={r.j} className="word-reel__row" data-k={r.k} style={{ ["--k" as string]: r.k }}>{r.text}</span>
        ))}
      </div>
      <NextLink href={cta.href} className="word-reel__cta">{cta.label}</NextLink>
    </section>
  );
}
