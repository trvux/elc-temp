import { useId } from "react";

// Ma trận Bayer 4x4: ô có giá trị < mật độ thì được tô. Mật độ 0..16 (16 = đặc).
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const CELL = 2; // px mỗi ô; một ô mẫu = 8x8px

/** Một mẫu dither (chấm li ti) cho vùng tô của biểu đồ. Dùng trong `<defs>` của SVG. */
export function DitherPattern({ id, density, color }: { id: string; density: number; color: string }) {
  const cells = BAYER.flatMap((row, y) => row.map((v, x) => ({ x, y, on: v < density }))).filter((c) => c.on);
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={CELL * 4} height={CELL * 4}>
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x * CELL} y={c.y * CELL} width={CELL} height={CELL} fill={color} />
      ))}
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
