"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartFigure } from "@/shared/components/patterns/chart-figure";
import { DitherPattern, useDitherId } from "@/shared/components/patterns/dither";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/components/ui/chart";

const CONFIG = { count: { label: "Số lượng", color: "var(--chart-1)" } } satisfies ChartConfig;
const ROW = 32; // px mỗi hàng

/** Thanh ngang xếp hạng, một màu, tô dither. Chiều cao theo số hàng. */
export function HorizontalBars({
  label,
  unit,
  items,
}: {
  label: string;
  unit: string;
  items: { name: string; count: number }[];
}) {
  const id = useDitherId();
  return (
    <ChartFigure
      label={label}
      summary={`${items.length} mục, cao nhất là ${items[0]?.name ?? "không có"} (${items[0]?.count ?? 0} ${unit}).`}
      columns={["Tên", unit]}
      rows={items.map((i) => [i.name, i.count])}
    >
      <ChartContainer config={CONFIG} className="aspect-auto w-full" style={{ height: items.length * ROW + 24 }}>
        <BarChart data={items} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }} accessibilityLayer>
          <defs>
            <DitherPattern id={id} density={9} color="var(--color-count)" />
          </defs>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            dataKey="name"
            type="category"
            tickLine={false}
            axisLine={false}
            width={190}
            tickFormatter={(v: string) => (v.length > 30 ? `${v.slice(0, 29)}…` : v)}
          />
          <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
          <Bar dataKey="count" fill={`url(#${id})`} stroke="var(--color-count)" strokeWidth={1} radius={2} />
        </BarChart>
      </ChartContainer>
    </ChartFigure>
  );
}
