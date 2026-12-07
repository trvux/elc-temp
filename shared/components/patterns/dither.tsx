"use client";

import { useId } from "react";

/**
 * Các kiểu dither cho vùng tô biểu đồ. Mật độ chung 0..1 (1 = đặc).
 * - bayer: ma trận Bayer 8x8, chấm vuông 1px (kiểu màn hình cũ).
 * - halftone: chấm tròn to nhỏ theo mật độ (kiểu in báo).
 * - hatch: nét kẻ chéo 45°, dày mỏng theo mật độ (kiểu bản vẽ kỹ thuật).
 * - stipple: hạt rải ngẫu nhiên cố định (kiểu chấm bút kim).
 * Mẫu đứng yên: trượt mẫu chấm 1px qua nửa pixel làm màn nháy, nên chuyển động chỉ ở lúc biểu đồ hiện ra.
 */
import type { DitherVariant } from "@/shared/components/patterns/dither-variants";

const B4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const BAYER = Array.from({ length: 8 }, (_, y) =>
  Array.from(
    { length: 8 },
    (_, x) => 4 * B4[y % 4][x % 4] + [0, 2, 3, 1][(y >> 2) * 2 + (x >> 2)],
  ),
);

// Nhiễu cố định 16x16 (hàm băm số nguyên): cùng đầu vào thì cùng hình, server và trình duyệt khớp nhau.
const NOISE_SIZE = 16;
const NOISE = Array.from({ length: NOISE_SIZE * NOISE_SIZE }, (_, i) => {
  let h = (i + 1) * 374761393;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
});

function Cells({
  size,
  on,
  color,
}: {
  size: number;
  on: (x: number, y: number) => boolean;
  color: string;
}) {
  const rects = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (on(x, y))
        rects.push(
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill={color}
          />,
        );
  return <>{rects}</>;
}

/** Một mẫu dither trong `<defs>` của SVG. */
export function DitherPattern({
  id,
  density,
  color,
  variant = "bayer",
}: {
  id: string;
  /** 0..1 */
  density: number;
  color: string;
  variant?: DitherVariant;
}) {
  const d = Math.min(1, Math.max(0, density));
  if (variant === "halftone") {
    const s = 5;
    const r = Math.min(s / 2, Math.sqrt((d * s * s) / Math.PI));
    return (
      <pattern id={id} patternUnits="userSpaceOnUse" width={s} height={s}>
        {d >= 1 ? (
          <rect width={s} height={s} fill={color} />
        ) : (
          <circle cx={s / 2} cy={s / 2} r={r} fill={color} />
        )}
      </pattern>
    );
  }
  if (variant === "hatch") {
    const s = 5;
    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={s}
        height={s}
        patternTransform="rotate(45)"
      >
        <rect width={Math.max(0.6, d * s)} height={s} fill={color} />
      </pattern>
    );
  }
  if (variant === "stipple") {
    return (
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={NOISE_SIZE}
        height={NOISE_SIZE}
      >
        <Cells
          size={NOISE_SIZE}
          color={color}
          on={(x, y) => NOISE[y * NOISE_SIZE + x] < d}
        />
      </pattern>
    );
  }
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={8} height={8}>
      <Cells size={8} color={color} on={(x, y) => BAYER[y][x] < d * 64} />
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
