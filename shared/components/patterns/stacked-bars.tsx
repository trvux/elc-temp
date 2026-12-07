"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartFigure } from "@/shared/components/patterns/chart-figure";
import type { DitherVariant } from "@/shared/components/patterns/dither-variants";
import {
  DitherPattern,
  DitherSwatch,
  useDitherId,
} from "@/shared/components/patterns/dither";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/components/ui/chart";

// Mật độ dither theo thứ tự nhóm: nhóm đầu đặc nhất. Phân biệt nhóm bằng mật độ, không bằng màu.
const DENSITIES = [0.75, 0.55, 0.4, 0.25];

/** Cột xếp chồng theo nhóm (vd. kênh liên hệ). Mỗi nhóm một mật độ dither. `data[].week` là nhãn trục X. */
export function StackedBars({
  label,
  data,
  series,
  dither,
}: {
  label: string;
  data: Record<string, string | number>[];
  series: { key: string; label: string }[];
  dither?: DitherVariant;
}) {
  const id = useDitherId();
  const config: ChartConfig = Object.fromEntries(
    series.map((s, i) => [
      s.key,
      { label: s.label, color: `var(--chart-${(i % 5) + 1})` },
    ]),
  );
  const pid = (i: number) => `${id}-${i}`;
  const total = data.reduce(
    (s, d) => s + series.reduce((a, k) => a + Number(d[k.key] ?? 0), 0),
    0,
  );
  return (
    <ChartFigure
      label={label}
      summary={`${total} yêu cầu trong ${data.length} tuần, chia theo ${series.map((s) => s.label).join(", ")}.`}
      columns={["Tuần bắt đầu", ...series.map((s) => s.label)]}
      rows={data.map((d) => [
        String(d.week),
        ...series.map((s) => Number(d[s.key] ?? 0)),
      ])}
    >
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart
          data={data}
          margin={{ left: 0, right: 8, top: 8 }}
          accessibilityLayer
        >
          <defs>
            {series.map((s, i) => (
              <DitherPattern
                key={s.key}
                id={pid(i)}
                density={DENSITIES[i % DENSITIES.length]}
                color={`var(--chart-${(i % 5) + 1})`}
                variant={dither}
              />
            ))}
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="week"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={28}
            allowDecimals={false}
          />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              stackId="a"
              fill={`url(#${pid(i)})`}
              stroke={`var(--chart-${(i % 5) + 1})`}
              strokeWidth={1}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <ul
        className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
        aria-hidden="true"
      >
        {series.map((s, i) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <DitherSwatch patternId={pid(i)} />
            {s.label}
          </li>
        ))}
      </ul>
    </ChartFigure>
  );
}
