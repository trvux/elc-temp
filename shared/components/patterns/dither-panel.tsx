"use client";

import { DitherPattern, useDitherId } from "@/shared/components/patterns/dither";

/** Mảng trang trí: các dải dither chuyển động, mật độ giảm dần từ dưới lên. Chỉ để nhìn (aria-hidden). */
export function DitherPanel({ className }: { className?: string }) {
  const id = useDitherId();
  const bands = [
    { density: 6, color: "var(--chart-3)", drift: 6 },
    { density: 14, color: "var(--chart-2)", drift: 5 },
    { density: 26, color: "var(--chart-1)", drift: 4 },
    { density: 40, color: "var(--chart-1)", drift: 3.5 },
    { density: 56, color: "var(--chart-1)", drift: 3 },
  ];
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        {bands.map((b, i) => (
          <DitherPattern key={i} id={`${id}-${i}`} density={b.density} color={b.color} drift={b.drift} />
        ))}
      </defs>
      {bands.map((_, i) => (
        <rect key={i} x="0" y={`${40 + i * 12}%`} width="100%" height="13%" fill={`url(#${id}-${i})`} />
      ))}
    </svg>
  );
}
