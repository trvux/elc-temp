"use client";

import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";

// Ô 03 của hero (elc-temp#115): pane chữ "câu cố định + danh sách chữ chạy lên" học superlogical.com (pane "We are building the multiplexer for ...").
// Đo từ trang gốc (1420x840): câu 2 dòng màu sáng, chữ hiện tại màu cam, dưới là các chữ xám nhỏ dần, mờ dần, lệch phải dần; mỗi ~1,2 s trượt lên một dòng.
// Từ khoá lấy từ trang giới thiệu ELC (loại công trình ELC thi công). Người dùng giảm chuyển động: đứng yên ở từ đầu. Đọc màn hình: một câu đầy đủ, danh sách chạy ẩn.
const VISIBLE = 5;
const STEP_MS = 1300;
const HOLD_MS = 4200;

const mod = (a: number, n: number) => ((a % n) + n) % n;

export function WordReel({ lead, words, cta, summary }: { lead: string; words: string[]; cta: { label: string; href: string }; summary: string }) {
  const n = words.length;
  const [tick, setTick] = useState(0);
  const [still, setStill] = useState(true);
  const [paused, setPaused] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);
  const atEnd = mod(tick, n) === n - 1;

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Tự chạy: mỗi STEP_MS một dòng; tới từ cuối thì dừng HOLD_MS rồi chạy tiếp vòng mới (không nhảy). Rê chuột vào danh sách thì tạm dừng.
  useEffect(() => {
    if (still || paused) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) setTick((v) => v + 1);
    }, atEnd ? HOLD_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [tick, still, paused, atEnd]);

  // Cuộn chuột hoặc vuốt trackpad TRÊN danh sách thì xoay (cộng dồn 70px mới nhảy một dòng, nghỉ 260ms giữa hai dòng để quán tính trackpad không làm nhảy nhiều dòng).
  useEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    let acc = 0;
    let lock = 0;
    let idle = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      window.clearTimeout(idle);
      idle = window.setTimeout(() => { acc = 0; }, 160);
      const now = performance.now();
      if (now - lock < 260) return;
      acc += e.deltaY;
      if (Math.abs(acc) < 70) return;
      setTick((v) => v + (acc > 0 ? 1 : -1));
      acc = 0;
      lock = now;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("wheel", onWheel); window.clearTimeout(idle); };
  }, []);

  // Hàng k (-1..VISIBLE) theo chỉ số tuyệt đối tick + k: khoá không đổi khi trượt nên CSS trượt mượt; dòng thuộc vòng sau chỉ hiện khi tick đã sang vòng đó.
  const rows = Array.from({ length: VISIBLE + 2 }, (_, i) => {
    const k = i - 1;
    const abs = tick + k;
    return { abs, k, text: words[mod(abs, n)], show: k <= 0 || Math.floor(abs / n) === Math.floor(tick / n) };
  }).filter((r) => r.show);

  return (
    <section aria-label="03 hero · chữ chạy" className="word-reel min-w-0 rounded-[14px] bg-pane">
      <h2 className="sr-only">{summary}</h2>
      <div ref={groupRef} aria-hidden className="word-reel__group text-hero font-normal" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <p className="word-reel__lead">{lead}</p>
        <div className="word-reel__list">
          {rows.map((r) => (
            <span key={r.abs} className="word-reel__row" data-k={r.k} style={{ ["--k" as string]: r.k }}>{r.text}</span>
          ))}
        </div>
      </div>
      <NextLink href={cta.href} className="word-reel__cta">{cta.label}</NextLink>
    </section>
  );
}
