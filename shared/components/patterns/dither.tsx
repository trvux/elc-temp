"use client";

import { useId, useSyncExternalStore } from "react";

// Ma trận Bayer 8x8 (64 mức), sinh từ 4x4. Ô có giá trị < mật độ thì được tô. Mật độ 0..64 (64 = đặc).
const B4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const BAYER = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => 4 * B4[y % 4][x % 4] + [0, 2, 3, 1][(y >> 2) * 2 + (x >> 2)]),
);
const SIZE = 8;
const CELL = 1; // px mỗi ô: chấm nhuyễn

const REDUCED = "(prefers-reduced-motion: reduce)";

/** Người dùng tắt chuyển động trong hệ điều hành thì không chạy animation. Phía server coi như đã tắt. */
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

/** Một mẫu dither (chấm li ti) cho vùng tô của biểu đồ. Dùng trong `<defs>` của SVG. */
export function DitherPattern({
  id,
  density,
  color,
  drift = 3,
}: {
  id: string;
  density: number;
  color: string;
  /** Giây để mẫu trôi hết một ô (8px). 0 = đứng yên. */
  drift?: number;
}) {
  const reduced = useReducedMotion();
  const cells = BAYER.flatMap((row, y) => row.map((v, x) => ({ x, y, on: v < density }))).filter((c) => c.on);
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={SIZE * CELL} height={SIZE * CELL}>
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x * CELL} y={c.y * CELL} width={CELL} height={CELL} fill={color} />
      ))}
      {!reduced && drift > 0 && (
        <animateTransform
          attributeName="patternTransform"
          type="translate"
          from="0 0"
          to={`${SIZE * CELL} ${SIZE * CELL}`}
          dur={`${drift}s`}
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
    <svg width="12" height="12" aria-hidden="true" className="shrink-0 rounded-[2px] border border-border">
      <rect width="12" height="12" fill={`url(#${patternId})`} />
    </svg>
  );
}
