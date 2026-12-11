"use client";

import { useId, useSyncExternalStore } from "react";

/**
 * Dither kẻ chéo (chủ dự án chọn 12/2026). Nét chéo vẽ bằng ô 1px theo bậc thang, chu kỳ 4px.
 * Chuyển động: dịch đúng 1px mỗi bước (rời rạc, không nội suy) nên nét luôn nằm trọn pixel, không nháy.
 * Mật độ 0..1 quyết định độ dày nét (1 đến 4 ô).
 */
const PERIOD = 4;
const REDUCED = "(prefers-reduced-motion: reduce)";

/** Người dùng tắt chuyển động trong hệ điều hành thì đứng yên. Phía server coi như đã tắt. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(REDUCED);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );
}

/** Một mẫu kẻ chéo trong `<defs>` của SVG. `step` là mili giây mỗi bước 1px; 0 = đứng yên. */
export function DitherPattern({
  id,
  density,
  color,
  step = 140,
}: {
  id: string;
  /** 0..1 */
  density: number;
  color: string;
  step?: number;
}) {
  const reduced = useReducedMotion();
  const width = Math.max(1, Math.min(PERIOD, Math.round(density * PERIOD)));
  const cells = [];
  for (let y = 0; y < PERIOD; y++)
    for (let x = 0; x < PERIOD; x++)
      if ((x + y) % PERIOD < width)
        cells.push(
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill={color}
          />,
        );
  const values = Array.from({ length: PERIOD }, (_, i) => `${i} 0`).join(";");
  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={PERIOD}
      height={PERIOD}
    >
      {cells}
      {!reduced && step > 0 && (
        <animateTransform
          attributeName="patternTransform"
          type="translate"
          values={values}
          calcMode="discrete"
          dur={`${(PERIOD * step) / 1000}s`}
          repeatCount="indefinite"
        />
      )}
    </pattern>
  );
}

/** Mã định danh duy nhất (không dấu hai chấm) để tham chiếu `url(#...)`. */
export function useDitherId(): string {
  return `dither-${useId().replace(/:/g, "")}`;
}

/** Ô màu nhỏ cho chú giải, cùng mẫu với vùng tô trong biểu đồ. */
export function DitherSwatch({ patternId }: { patternId: string }) {
  return (
    <svg
      width="12"
      height="12"
      aria-hidden="true"
      className="shrink-0 rounded-[2px] border border-border"
    >
      <rect width="12" height="12" fill={`url(#${patternId})`} />
    </svg>
  );
}
