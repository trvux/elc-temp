"use client";

import NextLink from "next/link";
import { useEffect, useState } from "react";

// Ô 03 của hero (elc-temp#115): pane chữ "câu cố định + danh sách chữ chạy lên" học superlogical.com (pane "We are building the multiplexer for ...").
// Đo từ trang gốc (1420x840): câu 2 dòng màu sáng, chữ hiện tại màu cam, dưới là các chữ xám nhỏ dần, mờ dần, lệch phải dần; mỗi ~1,2 s trượt lên một dòng.
// Từ khoá lấy từ trang giới thiệu ELC (loại công trình ELC thi công). Người dùng giảm chuyển động: đứng yên ở từ đầu. Đọc màn hình: một câu đầy đủ, danh sách chạy ẩn.
const VISIBLE = 5;
const STEP_MS = 1400;

export function WordReel({ lead, words, cta, summary }: { lead: string; words: string[]; cta: { label: string; href: string }; summary: string }) {
  const [tick, setTick] = useState(0);
  const [still, setStill] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((t) => t + 1);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [still]);

  // Hàng k (-1..VISIBLE): khoá = tick + k, nên hàng k=1 giữ nguyên phần tử khi thành k=0 và CSS trượt nó lên.
  const rows = Array.from({ length: VISIBLE + 2 }, (_, i) => {
    const k = i - 1;
    const abs = tick + k;
    return { key: abs, k, text: words[((abs % words.length) + words.length) % words.length] };
  });

  return (
    <section aria-label="03 hero · chữ chạy" className="word-reel min-w-0 rounded-[14px] bg-pane">
      <h2 className="sr-only">{summary}</h2>
      <p aria-hidden className="word-reel__lead text-hero font-normal">{lead}</p>
      <div aria-hidden className="word-reel__list text-hero font-normal" style={{ height: `${VISIBLE * 1.15}em` }}>
        {rows.map((r) => (
          <span key={r.key} className="word-reel__row" data-k={r.k} style={{ ["--k" as string]: r.k }}>{r.text}</span>
        ))}
      </div>
      <NextLink href={cta.href} className="word-reel__cta">{cta.label}</NextLink>
    </section>
  );
}
