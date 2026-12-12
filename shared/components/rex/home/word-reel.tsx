"use client";

import { Mail, Phone } from "lucide-react";
import Image from "next/image";
import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";

import { useContacts } from "@/shared/providers/contact-provider";

// Ô 03 của hero (elc-temp#115): pane chữ "câu cố định + danh sách chữ chạy lên" học superlogical.com (pane "We are building the multiplexer for ...").
// Đo từ trang gốc (1420x840): câu 2 dòng màu sáng, chữ hiện tại màu cam, dưới là các chữ xám nhỏ dần, mờ dần, lệch phải dần; mỗi ~1,2 s trượt lên một dòng.
// Từ khoá lấy từ trang giới thiệu ELC (loại công trình ELC thi công). Người dùng giảm chuyển động: đứng yên ở từ đầu. Đọc màn hình: một câu đầy đủ, danh sách chạy ẩn.
// Ô 03 hiện các kênh liên hệ đang bật (cùng nguồn với chân trang: bảng liên hệ trong cài đặt), mỗi kênh một nút: logo + tên. Không có dữ liệu thì dùng nút "Xem dự án".
const BRAND_LOGO: Record<string, string> = { zalo: "zalo", facebook: "facebook", messenger: "messenger", youtube: "youtube", tiktok: "tiktok", email: "gmail" };
const CHANNELS = ["zalo", "phone", "messenger", "facebook", "email", "youtube", "tiktok"];
const NAME: Record<string, string> = { zalo: "Zalo", messenger: "Messenger", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok", email: "Email" };

const VISIBLE = 5;
const STEP_MS = 1300;
const HOLD_MS = 4200;

const formatPhone = (v: string) => (/^\d{10}$/.test(v) ? `${v.slice(0, 4)} ${v.slice(4, 7)} ${v.slice(7)}` : v);
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function WordReel({ lead, words, cta, summary }: { lead: string; words: string[]; cta: { label: string; href: string }; summary: string }) {
  const n = words.length;
  const channels = useContacts().filter((c) => c.isActive !== false && CHANNELS.includes(c.type)).sort((a, b) => CHANNELS.indexOf(a.type) - CHANNELS.indexOf(b.type));
  const [tick, setTick] = useState(0); // từ đang dừng (số nguyên, tuyệt đối); vòng sau = tick tăng tiếp
  const [pos, setPos] = useState(0); // vị trí đang vẽ (số thực), đuổi theo target để trượt mượt
  const [still, setStill] = useState(true);
  const [paused, setPaused] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);
  const target = useRef(0);
  const posRef = useRef(0);
  const raf = useRef(0);
  const atEnd = mod(tick, n) === n - 1;

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Vòng lặp vẽ: pos đuổi theo target (làm mượt kiểu lò xo), dừng khi tới nơi. Giảm chuyển động thì nhảy thẳng.
  const chase = () => {
    if (raf.current) return;
    const step = () => {
      const d = target.current - posRef.current;
      if (Math.abs(d) < 0.002 || still) {
        posRef.current = target.current;
        setPos(posRef.current);
        raf.current = 0;
        return;
      }
      posRef.current += d * 0.16;
      setPos(posRef.current);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const go = (t: number) => {
    target.current = t;
    setTick(Math.round(t));
    chase();
  };

  // Tự chạy: mỗi STEP_MS một dòng; tới từ cuối thì dừng HOLD_MS rồi chạy tiếp vòng mới. Rê chuột vào danh sách thì tạm dừng.
  useEffect(() => {
    if (still || paused) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) go(Math.round(target.current) + 1);
    }, atEnd ? HOLD_MS : STEP_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, still, paused, atEnd]);

  // Cuộn chuột hoặc vuốt trackpad TRÊN danh sách (chỉ màn hình lớn có chuột): danh sách đi theo ngón tay liên tục (100px = một dòng), cuộn xuống thì chữ chạy lên, cuộn lên thì chạy xuống.
  // Ngừng cuộn 140ms thì hít về dòng gần nhất.
  useEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    let idle = 0;
    const onWheel = (e: WheelEvent) => {
      // Chỉ chiếm cuộn ở màn hình lớn có chuột (ba cột như Rex, hero vừa một màn). Điện thoại, máy tính bảng, cửa sổ hẹp: cuộn trang bình thường, không bị kẹt trong ô.
      if (!window.matchMedia("(min-width: 100rem) and (hover: hover) and (pointer: fine)").matches) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 33 : 1; // dòng -> px
      target.current += (e.deltaY * unit) / 100;
      chase();
      window.clearTimeout(idle);
      idle = window.setTimeout(() => go(Math.round(target.current)), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("wheel", onWheel); window.clearTimeout(idle); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cửa sổ dòng quanh pos; k = abs - pos (số thực) nên mọi dòng trượt liên tục. Dòng thuộc vòng sau chỉ hiện khi đã sang vòng đó.
  const base = Math.floor(pos);
  const cycleNow = Math.floor(Math.round(pos) / n);
  const rows = Array.from({ length: VISIBLE + 5 }, (_, i) => {
    const abs = base - 2 + i;
    const k = abs - pos;
    const near = Math.max(0, 1 - Math.abs(k)); // 1 khi dòng đang ở vị trí hiện tại
    const below = k > 0 && Math.floor(abs / n) !== cycleNow ? 0 : Math.max(0, 0.85 - 0.17 * Math.max(k, 0));
    const opacity = k < -1 || k > VISIBLE + 0.5 ? 0 : Math.max(near, k >= 0 ? below : 0);
    return { abs, k, near, opacity, text: words[mod(abs, n)] };
  });

  return (
    <section aria-label="03 hero · chữ chạy" className="word-reel min-w-0 rounded-[14px] bg-pane">
      <h2 className="sr-only">{summary}</h2>
      <div ref={groupRef} aria-hidden className="word-reel__group text-hero font-normal" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <p className="word-reel__lead">{lead}</p>
        <div className="word-reel__list">
          {rows.map((r) => (
            <span key={r.abs} className="word-reel__row" style={{ ["--k" as string]: r.k, opacity: r.opacity, color: `color-mix(in oklab, var(--accent-orange) ${Math.round(r.near * 100)}%, var(--muted-foreground))` }}>{r.text}</span>
          ))}
        </div>
      </div>
      {channels.length ? (
        <ul aria-label="Liên hệ" className="word-reel__card" style={{ ["--rows" as string]: channels.length }}>
          {channels.map((c) => {
            const hint = c.type === "phone" || c.type === "zalo" ? formatPhone(c.value) : c.value;
            return (
              <li key={c.id}>
                <a href={c.href} className="word-reel__row-link" {...(c.isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {BRAND_LOGO[c.type] ? <Image src={`/images/home/brand/${BRAND_LOGO[c.type]}.png`} alt="" width={24} height={24} unoptimized /> : <span aria-hidden className={`word-reel__tile word-reel__tile--${c.type}`}>{c.type === "phone" ? <Phone strokeWidth={2} /> : <Mail strokeWidth={2} />}</span>}
                  <span>{c.type === "phone" ? "Gọi điện" : NAME[c.type] ?? c.label ?? c.value}</span>
                  {hint ? <small>{hint}</small> : null}
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <NextLink href={cta.href} className="word-reel__chip word-reel__chip--solo">{cta.label}</NextLink>
      )}
    </section>
  );
}
