"use client";

import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

// Ô 02 của hero (elc-temp#115): video dựng bằng Blender, học ô 04 của /rex nhưng thay terminal bằng bản vẽ CAD của ELC.
// Cảnh: các lớp bản vẽ (tường, kích thước, thiết bị, ống đồng, ống gió, nền) cách xa nhau, bay lại gộp thành một, rồi mở ra thành cửa sổ ứng dụng lớn nhìn thẳng
// (thanh tiêu đề + tab, pane mặt bằng, bảng thống kê, lớp bản vẽ), thò ra mép phải như Rex; chạy một lượt rồi dừng ở khung cuối; nút tròn góc phải dưới: đang chạy thì hiện Tạm dừng, dừng hoặc chạy xong thì hiện Phát. Không dock.
// Giao file: public/images/home/o02-{port|wide}-{light|dark}.mp4 (H.264, chạy mọi trình duyệt) + poster o02-poster-{port|wide}-{light|dark}.webp (khung cuối).
// Người bật "giảm chuyển động" hoặc chưa tải xong video chỉ thấy poster. Video chỉ tải một bản (đúng sáng/tối và khổ) và dừng khi cuộn ra khỏi màn hình.
const SHAPES = ["port", "wide"] as const;
const THEMES = ["light", "dark"] as const;
const SIZE = { port: [1200, 1370], wide: [1440, 960] } as const;

/** Video + nút tròn Tạm dừng/Phát. Gắn lại (key) mỗi khi đổi khổ hoặc sáng/tối nên trạng thái luôn bắt đầu từ "đang chạy". */
function StageVideo({ src, wrap }: { src: string; wrap: React.RefObject<HTMLDivElement | null> }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<"playing" | "paused" | "ended">("playing"); // paused = người xem bấm dừng; ended = đã chạy hết một lượt
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const el = wrap.current, v = vid.current;
    if (!el || !v) return;
    // Cuộn ra khỏi màn hình thì dừng, cuộn lại thì chạy tiếp, trừ khi người xem đã bấm dừng hoặc video đã chạy hết.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (stateRef.current === "playing") void v.play().catch(() => {}); } else v.pause(); });
    io.observe(el);
    return () => io.disconnect();
  }, [wrap]);

  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (state === "playing") { v.pause(); setState("paused"); return; }
    if (state === "ended") v.currentTime = 0;
    setState("playing");
    void v.play().catch(() => {});
  };

  return (
    <>
      <video
        ref={vid}
        className="stage-video"
        data-ready={ready ? "" : undefined}
        aria-hidden
        muted
        playsInline
        autoPlay
        preload="auto"
        onPlaying={() => setReady(true)}
        onEnded={() => setState("ended")}
      >
        <source src={`${src}.mp4`} type="video/mp4" />
      </video>
      <button type="button" className="stage-toggle" aria-label={state === "playing" ? "Tạm dừng video" : state === "ended" ? "Phát lại video" : "Phát video"} onClick={toggle}>
        {state === "playing" ? <Pause aria-hidden /> : <Play aria-hidden />}
      </button>
    </>
  );
}

export function QuoteWindow() {
  const { resolvedTheme } = useTheme();
  const [shape, setShape] = useState<"port" | "wide">("port");
  const [still, setStill] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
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
    <div ref={wrap} className="hero-stage min-w-0 rounded-[14px]">
      {/* Ảnh nền của ô: khi được phép chuyển động là KHUNG ĐẦU của video (video đè lên mà không nhảy cảnh); người bật giảm chuyển động thấy KHUNG CUỐI (cửa sổ đã mở). */}
      {THEMES.flatMap((t) => SHAPES.map((s) => (
        <picture key={`${t}-${s}`}>
          <source media="(prefers-reduced-motion: reduce)" srcSet={`/images/home/o02-poster-${s}-${t}.webp`} />
          <img
            src={`/images/home/o02-start-${s}-${t}.webp`}
            alt={t === "light" && s === "port" ? "Bản vẽ mặt bằng điều hòa và thông gió trong cửa sổ ứng dụng: mặt bằng, bảng thống kê thiết bị, lớp bản vẽ" : ""}
            aria-hidden={!(t === "light" && s === "port") || undefined}
            width={SIZE[s][0]}
            height={SIZE[s][1]}
            loading="lazy"
            decoding="async"
            className={`stage-art stage-art--${s} stage-art--${t}`}
          />
        </picture>
      )))}
      {still ? null : <StageVideo key={`${shape}-${theme}`} src={`/images/home/o02-${shape}-${theme}`} wrap={wrap} />}
      <span aria-hidden className="hero-stage__band" />
      <span aria-hidden className="hero-stage__grain" />
    </div>
  );
}
