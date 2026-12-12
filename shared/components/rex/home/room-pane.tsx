"use client";

import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

// Ô 06 (elc-temp#115), cạnh ô 07. Học cơ chế story-video của /rex: cảnh quay nghiêng một màn hình, vệt chọn đi lần lượt; nội dung là của ELC
// (bảng điều khiển: một dàn nóng, mỗi phòng bật tắt và chỉnh nhiệt độ riêng, cấp khí tươi). Chỉ là hình minh họa, ELC không bán phần mềm này.
// Video dựng bằng Blender từ màn hình vẽ theo token của trang, lặp liền mạch: public/images/home/o06-{port|wide}-{light|dark}.mp4 + o06-poster-*.webp.
// "wide" cho khổ 40–64rem (pane nằm ngang). Người bật "giảm chuyển động" chỉ thấy ảnh đứng; cuộn khỏi màn hình thì dừng.
const SHAPES = ["port", "wide"] as const;
const THEMES = ["light", "dark"] as const;
const SIZE = { port: [1000, 1180], wide: [1440, 960] } as const;

function LoopVideo({ src, wrap }: { src: string; wrap: React.RefObject<HTMLElement | null> }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(playing);
  useEffect(() => { playingRef.current = playing; }, [playing]);

  useEffect(() => {
    const el = wrap.current, v = vid.current;
    if (!el || !v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (playingRef.current) void v.play().catch(() => {}); } else v.pause(); });
    io.observe(el);
    return () => io.disconnect();
  }, [wrap]);

  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (playing) v.pause(); else void v.play().catch(() => {});
    setPlaying(!playing);
  };

  return (
    <>
      <video ref={vid} className="stage-video" data-ready={ready ? "" : undefined} aria-hidden muted loop playsInline autoPlay preload="metadata" onPlaying={() => setReady(true)}>
        <source src={`${src}.mp4`} type="video/mp4" />
      </video>
      <button type="button" className="stage-toggle" aria-label={playing ? "Tạm dừng video" : "Phát video"} onClick={toggle}>
        {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
      </button>
    </>
  );
}

export function RoomPane() {
  const { resolvedTheme } = useTheme();
  const [shape, setShape] = useState<"port" | "wide">("port");
  const [still, setStill] = useState(true);
  const wrap = useRef<HTMLElement>(null);
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    if (!window.matchMedia) return;
    const wide = window.matchMedia("(min-width: 40rem) and (max-width: 63.999rem)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setShape(wide.matches ? "wide" : "port"); setStill(rm.matches); };
    sync();
    wide.addEventListener("change", sync);
    rm.addEventListener("change", sync);
    return () => { wide.removeEventListener("change", sync); rm.removeEventListener("change", sync); };
  }, []);

  return (
    <section ref={wrap} aria-labelledby="room-pane-title" className="room-pane min-w-0 rounded-[14px] bg-pane">
      <h2 id="room-pane-title" className="sr-only">Một dàn nóng, mỗi phòng bật tắt riêng</h2>
      {THEMES.flatMap((t) => SHAPES.map((s) => (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh đứng đổi theo sáng/tối và khổ bằng CSS, như ô 02
        <img
          key={`${t}-${s}`}
          src={`/images/home/o06-poster-${s}-${t}.webp`}
          alt={t === "light" && s === "port" ? "Bảng điều khiển điều hòa cả nhà: nhiệt độ từng phòng, chế độ làm mát và cấp khí tươi" : ""}
          aria-hidden={!(t === "light" && s === "port") || undefined}
          width={SIZE[s][0]}
          height={SIZE[s][1]}
          loading="lazy"
          decoding="async"
          className={`stage-art stage-art--${s} stage-art--${t}`}
        />
      )))}
      {still ? null : <LoopVideo key={`${shape}-${theme}`} src={`/images/home/o06-${shape}-${theme}`} wrap={wrap} />}
      <p className="room-pane__note">Hình minh họa</p>
    </section>
  );
}
