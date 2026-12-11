"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartFigure } from "@/shared/components/rex/patterns/chart-figure";
import {
  DitherPattern,
  useDitherId,
} from "@/shared/components/rex/patterns/dither";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/components/rex/ui/chart";
import { shortenLabel } from "@/shared/lib/shorten-label";

const ROW = 32; // px mỗi hàng

/** Thanh ngang xếp hạng, một màu, tô dither. Chiều cao theo số hàng. */
export function HorizontalBars({
  label,
  unit,
  items,
  tone = 1,
}: {
  label: string;
  unit: string;
  items: { name: string; count: number }[];
  /** Màu biểu đồ: số 1 đến 5 ứng với `--chart-1`…`--chart-5`. */
  tone?: 1 | 2 | 3 | 4 | 5;
}) {
  const id = useDitherId();
  const config = {
    count: { label: unit, color: `var(--chart-${tone})` },
  } satisfies ChartConfig;
  return (
    <ChartFigure
      label={label}
      summary={`${items.length} mục, cao nhất là ${items[0]?.name ?? "không có"} (${items[0]?.count ?? 0} ${unit}).`}
      columns={["Tên", unit]}
      rows={items.map((i) => [i.name, i.count])}
    >
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: items.length * ROW + 24 }}
      >
        <BarChart
          data={items}
          layout="vertical"
          margin={{ left: 0, right: 16, top: 0, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            <DitherPattern id={id} density={0.5} color="var(--color-count)" />
          </defs>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            dataKey="name"
            type="category"
            tickLine={false}
            axisLine={false}
            width={190}
            tickFormatter={(v: string) => shortenLabel(v, 30)}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar
            dataKey="count"
            fill={`url(#${id})`}
            stroke="var(--color-count)"
            strokeWidth={1}
            radius={2}
          />
        </BarChart>
      </ChartContainer>
    </ChartFigure>
  );
}
