"use client";

import {
  DitherPattern,
  useDitherId,
} from "@/shared/components/rex/patterns/dither";

/**
 * Phễu theo bước: mỗi bước một dòng (nhãn, số, phần trăm) và một thanh tô kẻ chéo dài theo số lượng.
 * Là `<ol>` vì các bước có thứ tự; số và phần trăm là chữ thật nên trình đọc màn hình đọc được.
 */
export function FunnelSteps({
  label,
  steps,
}: {
  label: string;
  steps: { label: string; count: number }[];
}) {
  const id = useDitherId();
  const total = steps.reduce((s, x) => s + x.count, 0);
  const max = Math.max(1, ...steps.map((s) => s.count));
  return (
    <ol aria-label={label} className="flex flex-col gap-3">
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <DitherPattern id={id} density={0.5} color="var(--chart-1)" />
        </defs>
      </svg>
      {steps.map((s) => (
        <li key={s.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{s.label}</span>
            <span className="font-mono text-muted-foreground tabular-nums">
              <span className="text-foreground">{s.count}</span>
              {total > 0 && ` · ${Math.round((s.count / total) * 100)}%`}
            </span>
          </div>
          <svg aria-hidden="true" className="h-2 w-full overflow-visible">
            <rect width="100%" height="100%" rx="4" className="fill-muted" />
            {s.count > 0 && (
              <rect
                width={`${(s.count / max) * 100}%`}
                height="100%"
                rx="4"
                fill={`url(#${id})`}
                stroke="var(--chart-1)"
                strokeWidth={1}
              />
            )}
          </svg>
        </li>
      ))}
    </ol>
  );
}
