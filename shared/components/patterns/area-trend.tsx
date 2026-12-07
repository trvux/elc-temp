"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartFigure } from "@/shared/components/patterns/chart-figure";
import type { DitherVariant } from "@/shared/components/patterns/dither-variants";
import {
  DitherPattern,
  useDitherId,
} from "@/shared/components/patterns/dither";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/components/ui/chart";

const CONFIG = {
  count: { label: "Yêu cầu", color: "var(--chart-1)" },
} satisfies ChartConfig;

const dm = (d: string) => d.slice(5).split("-").reverse().join("/");

/** Xu hướng theo ngày: đường một màu, vùng dưới đường tô dither. `data[].date` dạng YYYY-MM-DD. */
export function AreaTrend({
  label,
  data,
  dither,
}: {
  label: string;
  data: { date: string; count: number }[];
  dither?: DitherVariant;
}) {
  const id = useDitherId();
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <ChartFigure
      label={label}
      summary={`${total} yêu cầu trong ${data.length} ngày, từ ${dm(data[0]?.date ?? "")} đến ${dm(data.at(-1)?.date ?? "")}.`}
      columns={["Ngày", "Số yêu cầu"]}
      rows={data.map((d) => [dm(d.date), d.count])}
    >
      <ChartContainer
        config={CONFIG}
        className="dither-fade aspect-auto h-64 w-full"
      >
        <AreaChart
          data={data}
          margin={{ left: 0, right: 8, top: 8 }}
          accessibilityLayer
        >
          <defs>
            <DitherPattern
              id={id}
              density={0.55}
              color="var(--color-count)"
              variant={dither}
            />
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={dm}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={28}
            allowDecimals={false}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(d) => dm(String(d))}
              />
            }
          />
          <Area
            dataKey="count"
            type="linear"
            stroke="var(--color-count)"
            strokeWidth={1.5}
            fill={`url(#${id})`}
            dot={false}
            activeDot={{ r: 3 }}
          />
        </AreaChart>
      </ChartContainer>
    </ChartFigure>
  );
}
