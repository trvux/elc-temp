"use client";

// Ô 06: hàng ba pane bằng nhau theo hệ thống (điều hòa, khí tươi, nhà hoàn thiện); phần hình ở trên có hai dải thẻ ảnh tách biệt, song song, trôi ngược chiều
// (thẻ kiểu "press kit" của /rex). Rê chuột hoặc chạm thì thẻ nhảy to, thẻ có video thì chạy clip.
// Vẽ trên canvas; ảnh chỉ tải khi sắp cuộn tới, ảnh lớn và clip chỉ tải khi rê tới.
// Canvas không cho máy tìm kiếm thấy ảnh, nên mỗi ô có lưới "Xem ảnh" là <img> thật kèm alt, đóng sẵn và tải lười.
// Từ khóa chỉ nằm trong link trỏ về trang sở hữu, tiêu đề ô giữ chung chung để trang chủ không tranh.
import { Images, Pause, Play, X } from "lucide-react";
import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";

import { GROUPS } from "./tile-strip.data";

const ATLAS = { cols: 8, w: 256, h: 192 };
const SPEED = [24, -20]; // px mỗi giây theo dải (trên, dưới), dấu = chiều; cả ba pane cùng chiều để dải đọc liền qua khe
const CURVE = 0.018; // biên độ sóng theo bề rộng pane; 0 = thẳng
// Chữ dưới mỗi pane đọc như một mạch (giọng theo design-system/rules/voice.md, bản nháp chủ dự án sửa): ba tiêu đề là ba lợi ích khách thấy được (mát, không khí mới, trần gọn), viết bằng chữ khách dùng,
// ba mô tả nói điều khách nhận được, mỗi câu mở một kiểu, dài ngang nhau. Từ khóa chỉ nằm trong link về trang sở hữu.
const COPY: { title: string; parts: (string | [string, string])[] }[] = [
  { title: "Mát đều mọi phòng.", parts: ["Một cụm ", ["máy lạnh trung tâm VRV", "/dich-vu/dieu-hoa-trung-tam"], " cho cả nhà, dàn lạnh ", ["âm trần", "/san-pham/may-lanh-am-tran-da-huong-thoi"], " hay ", ["giấu trần", "/san-pham/may-lanh-giau-tran-noi-ong-gio"], " tùy từng phòng."] },
  { title: "Không khí trong nhà luôn mới.", parts: ["Gió ngoài trời được lọc bụi rồi mới vào nhà, nhờ ", ["cấp gió tươi thu hồi nhiệt", "/dich-vu/he-thong-cap-gio-tuoi-thu-hoi-nhiet"], " nên hơi mát không mất đi."] },
  { title: "Trần nhà không lộ máy.", parts: ["Máy và ống nằm gọn trong trần, nhà bàn giao nhìn rất sạch. ", ["Xem dự án", "/du-an"], " ELC đã làm."] },
];
const STEP = 0.86; // khoảng cách thẻ theo bề rộng thẻ, <1 là đè mép
const PAD = 30; // chừa chỗ cho bóng đổ quanh thẻ

type Card = { x: number; y: number; turn: number; i: number };

function ArcStrip({ group }: { group: number }) {
  const { title, cards: list } = GROUPS[group];
  const copy = COPY[group];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const stop = useRef(false);

  useEffect(() => {
    const el = canvas.current!;
    if (typeof IntersectionObserver === "undefined") return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let ctx: CanvasRenderingContext2D | null = null;
    let atlas: HTMLImageElement | null = null;
    let base: HTMLCanvasElement | null = null;
    let sprites: HTMLCanvasElement[] = [];
    const top = 0; // hình chiếm cả khung vẽ, chữ nằm dưới khung
    let W = 0, H = 0, w = 0, h = 0, dpr = 1;
    let paper = "white";
    let font = "sans-serif";
    let cards: Card[] = [];
    let time = 0, boost = 0, lastY = window.scrollY;
    let prev: number | undefined;
    let frame = 0;
    let dirty = true;
    let lifted: HTMLCanvasElement | null = null;
    let active: { i: number; since: number; hi: HTMLImageElement; clip: HTMLVideoElement | null } | null = null;

    const measure = () => {
      dpr = Math.min(window.innerWidth < 640 ? 1.5 : 2, window.devicePixelRatio || 1); // điện thoại: bớt điểm ảnh cho nhẹ
      W = el.clientWidth;
      H = el.clientHeight;
      w = window.innerWidth < 640 ? Math.round(Math.min(100, H * 0.4)) : Math.max(104, Math.min(136, Math.round(H * 0.38)));
      h = w * 0.75;
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
      const style = getComputedStyle(el);
      paper = style.getPropertyValue("--background").trim() || "white";
      font = style.fontFamily;
      sprites = [];
      base = null;
      lifted = null;
      dirty = true;
    };

    const canvasOf = () => {
      const c = document.createElement("canvas");
      c.width = Math.ceil((w + PAD * 2) * dpr);
      c.height = Math.ceil((h + PAD * 2) * dpr);
      return c;
    };
    // Thẻ trắng có bóng, làm mờ một lần rồi mọi thẻ dùng lại.
    const blank = () => {
      if (base) return base;
      base = canvasOf();
      const c = base.getContext("2d")!;
      c.scale(dpr, dpr);
      c.translate(PAD, PAD);
      c.shadowColor = "rgba(0,0,0,0.3)";
      c.shadowBlur = 18 * dpr;
      c.shadowOffsetY = 8 * dpr;
      c.fillStyle = paper;
      c.beginPath();
      c.roundRect(0, 0, w, h, 14);
      c.fill();
      return base;
    };
    const cell = (c: CanvasRenderingContext2D, i: number, x: number, y: number, cw: number, ch: number) => {
      c.drawImage(atlas!, (i % ATLAS.cols) * ATLAS.w, Math.floor(i / ATLAS.cols) * ATLAS.h, ATLAS.w, ATLAS.h, x, y, cw, ch);
    };
    const sprite = (i: number) => {
      if (sprites[i]) return sprites[i];
      if (!atlas?.complete || !atlas.naturalWidth) return null;
      const s = canvasOf();
      const c = s.getContext("2d")!;
      c.scale(dpr, dpr);
      c.drawImage(blank(), 0, 0, w + PAD * 2, h + PAD * 2);
      c.translate(PAD, PAD);
      c.beginPath();
      c.roundRect(3, 3, w - 6, h - 6, 11);
      c.clip();
      cell(c, i, 3, 3, w - 6, h - 6);
      if (list[i][2]) { // dấu "có video"
        c.fillStyle = "rgba(0,0,0,0.55)";
        c.beginPath();
        c.arc(w - 18, h - 18, 10, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "white";
        c.beginPath();
        c.moveTo(w - 21, h - 23);
        c.lineTo(w - 13, h - 18);
        c.lineTo(w - 21, h - 13);
        c.fill();
      }
      sprites[i] = s;
      return s;
    };

    // Hai dải tách biệt, song song, ngang bằng nhau ở cả ba pane, uốn sóng nhẹ đúng một nhịp mỗi pane: đầu và cuối pane cùng độ cao và cùng độ dốc nên dải liền qua khe giữa các pane, không chùng xuống ở mép. Thẻ nghiêng theo tiếp tuyến.
    // Thẻ chẵn đi dải trên, lẻ đi dải dưới.
    const place = () => {
      const sag = W * CURVE;
      const gap = w * STEP;
      cards = [0, 1].flatMap((r) => {
        const own = list.map((_, i) => i).filter((i) => i % 2 === r);
        // đủ thẻ để phủ kín bề ngang dù nhóm ít ảnh
        const count = own.length * Math.ceil((W + w * 2) / (gap * own.length));
        const period = gap * count;
        const cy = top + (H - top) * (r ? 0.72 : 0.28);
        return Array.from({ length: count }, (_, k) => {
          const at = (((k * gap + time * SPEED[r]) % period) + period) % period;
          const x = at - (period - W) / 2;
          const ph = (2 * Math.PI * x) / W;
          return { i: own[k % own.length], x, y: cy + sag * Math.sin(ph), turn: Math.atan(((2 * Math.PI * sag) / W) * Math.cos(ph)) };
        }).sort((a, b) => b.x - a.x); // thẻ bên trái nằm trên
      });
    };

    /** Thẻ đang phóng to: dựng thẳng, to dần, không tràn khỏi ô. */
    const popped = (now: number) => {
      const card = cards.find((c) => c.i === active!.i && Math.abs(c.x - W / 2) <= W / 2 + w) ?? cards[0];
      const t = still ? 1 : Math.min(1, (now - active!.since) / 220);
      const k = 1 - (1 - t) ** 3;
      const full = Math.min(2.8, (W - 20) / w, (H - 16) / h);
      const scale = 1 + (full - 1) * k;
      const pw = w * scale, ph = h * scale;
      const x = Math.min(W - pw / 2 - 8, Math.max(pw / 2 + 8, card.x));
      const y = Math.min(H - ph / 2 - 8, Math.max(ph / 2 + 8, card.y));
      return { card, x, y, w: pw, h: ph, turn: card.turn * (1 - k), k, full };
    };

    const draw = (now: number) => {
      ctx ??= el.getContext("2d");
      if (!ctx) return;
      place();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      const p = active ? popped(now) : null;
      for (const card of cards) {
        if (card === p?.card || card.x < -w || card.x > W + w) continue;
        const s = sprite(card.i);
        if (!s) continue;
        ctx.setTransform(dpr, 0, 0, dpr, card.x * dpr, card.y * dpr);
        ctx.rotate(card.turn);
        ctx.drawImage(s, -w / 2 - PAD, -h / 2 - PAD, s.width / dpr, s.height / dpr);
      }
      if (!p || !atlas?.complete) return;
      const c = ctx;
      c.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
      c.rotate(p.turn);
      c.translate(-p.w / 2, -p.h / 2);
      if (!lifted) {
        const fw = w * p.full, fh = h * p.full;
        lifted = document.createElement("canvas");
        lifted.width = Math.ceil((fw + PAD * 4) * dpr);
        lifted.height = Math.ceil((fh + PAD * 4) * dpr);
        const l = lifted.getContext("2d")!;
        l.scale(dpr, dpr);
        l.shadowColor = "rgba(0,0,0,0.45)";
        l.shadowBlur = 30 * dpr;
        l.shadowOffsetY = 14 * dpr;
        l.fillStyle = paper;
        l.beginPath();
        l.roundRect(PAD * 2, PAD * 2, fw, fh, 18);
        l.fill();
      }
      const k = p.w / (w * p.full);
      c.drawImage(lifted, -PAD * 2 * k, -PAD * 2 * k, (lifted.width / dpr) * k, (lifted.height / dpr) * k);
      c.save();
      c.beginPath();
      c.roundRect(4, 4, p.w - 8, p.h - 8, 14);
      c.clip();
      // ảnh lớn chỉ tải khi rê tới; trong lúc chờ dùng ảnh trong tấm ghép
      const { clip, hi } = active!;
      if (clip && clip.readyState >= 2) c.drawImage(clip, 4, 4, p.w - 8, p.h - 8);
      else if (hi.complete && hi.naturalWidth) c.drawImage(hi, 4, 4, p.w - 8, p.h - 8);
      else cell(c, active!.i, 4, 4, p.w - 8, p.h - 8);
      const shade = c.createLinearGradient(0, p.h - 56, 0, p.h);
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.75)");
      c.globalAlpha = p.k;
      c.fillStyle = shade;
      c.fillRect(4, p.h - 56, p.w - 8, 56);
      c.fillStyle = "white";
      c.font = `500 14px ${font}`;
      c.fillText(list[active!.i][1], 16, p.h - 16);
      c.globalAlpha = 1;
      c.restore();
    };

    const tick = (now: number) => {
      const dt = prev === undefined ? 0 : Math.min(now - prev, 50) / 1000;
      prev = now;
      boost *= Math.exp(-dt * 3);
      const run = !still && !stop.current && !active;
      if (run) time += dt * (1 + boost);
      if (run || dirty || (active && (active.clip || now - active.since < 300))) {
        dirty = false;
        draw(now);
      }
      frame = requestAnimationFrame(tick);
    };

    const hit = (e: PointerEvent): number | null => {
      const box = el.getBoundingClientRect();
      const px = e.clientX - box.left, py = e.clientY - box.top;
      const inside = (x: number, y: number, cw: number, ch: number, turn: number) => {
        const dx = px - x, dy = py - y;
        return Math.abs(dx * Math.cos(turn) + dy * Math.sin(turn)) <= cw / 2 && Math.abs(-dx * Math.sin(turn) + dy * Math.cos(turn)) <= ch / 2;
      };
      if (active) {
        const p = popped(performance.now());
        if (inside(p.x, p.y, p.w, p.h, p.turn)) return active.i;
      }
      for (let k = cards.length - 1; k >= 0; k--) if (inside(cards[k].x, cards[k].y, w, h, cards[k].turn)) return cards[k].i;
      return null;
    };
    const lift = (i: number | null) => {
      if (i === (active?.i ?? null)) return;
      active?.clip?.pause();
      if (i === null) active = null;
      else {
        const [name, , video] = list[i];
        const hi = new Image();
        hi.onload = () => { dirty = true; };
        hi.src = `/images/home/o06-tiles/${name}.webp`;
        let clip: HTMLVideoElement | null = null;
        if (video && !still) {
          clip = document.createElement("video");
          clip.muted = true;
          clip.loop = true;
          clip.playsInline = true;
          clip.src = `/images/home/o06-tiles/${name}.mp4`;
          void clip.play()?.catch(() => {}); // trình duyệt chặn tự phát thì vẫn còn ảnh
        }
        active = { i, since: performance.now(), hi, clip };
      }
      el.style.cursor = i === null ? "" : "pointer";
      el.style.zIndex = i === null ? "" : "2"; // thẻ phóng to phải nằm trên tên nhóm và link
      lifted = null;
      dirty = true;
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") lift(hit(e)); };
    const onLeave = (e: PointerEvent) => { if (e.pointerType === "mouse") lift(null); };
    const onTap = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      const i = hit(e);
      lift(i === active?.i ? null : i);
    };
    const onScroll = () => {
      const y = window.scrollY;
      boost = Math.min(14, boost + Math.abs(y - lastY) * 0.06);
      lastY = y;
    };

    const load = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      load.disconnect();
      measure();
      atlas = new Image();
      atlas.onload = () => { dirty = true; };
      atlas.src = `/images/home/o06-atlas-${group}.webp`;
    }, { rootMargin: "800px" });
    const view = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      prev = undefined;
      if (e.isIntersecting) { dirty = true; frame = requestAnimationFrame(tick); }
    });
    load.observe(el);
    view.observe(el);
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { if (atlas) measure(); });
    resize?.observe(el);
    let dark = document.documentElement.classList.contains("dark");
    const theme = new MutationObserver(() => {
      const next = document.documentElement.classList.contains("dark");
      if (next !== dark) { dark = next; measure(); }
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerup", onTap);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      active?.clip?.pause();
      load.disconnect();
      view.disconnect();
      resize?.disconnect();
      theme.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerup", onTap);
      window.removeEventListener("scroll", onScroll);
    };
  }, [group, list]);

  const id = `tiles-title-${group}`;
  return (
    <section aria-labelledby={id} className="tiles min-w-0 rounded-[14px] bg-pane">
      <div className="tiles__media">
        <canvas ref={canvas} className="tiles__canvas" role="img" aria-label={`Ảnh công trình ELC: ${title.toLowerCase()}`} />
      </div>
      <details className="tiles__all">
        <summary aria-label={`Xem ${list.length} ảnh ${title.toLowerCase()}`}>
          <Images aria-hidden="true" />
          <X aria-hidden="true" />
        </summary>
        <ul>
          {list.map(([name, caption, , alt]) => (
            <li key={name}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh đã cắt đúng cỡ */}
                <img src={`/images/home/o06-tiles/${name}.webp`} alt={alt} width={720} height={540} loading="lazy" decoding="async" />
                <figcaption>{caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </details>
      <button type="button" className="tiles__pause" aria-label={paused ? "Cho chạy" : "Tạm dừng"} onClick={() => { stop.current = !paused; setPaused(!paused); }}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </button>
      <div className="tiles__body">
        <h2 id={id}>{copy.title}</h2>
        <p>{copy.parts.map((part, k) => (typeof part === "string" ? part : <NextLink key={k} href={part[1]}>{part[0]}</NextLink>))}</p>
      </div>
    </section>
  );
}

export function TileStrip() {
  return (
    <div className="tiles-row">
      {GROUPS.map((g, i) => <ArcStrip key={g.title} group={i} />)}
    </div>
  );
}
