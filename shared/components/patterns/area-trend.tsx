"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/components/ui/chart";

const CONFIG = { count: { label: "Yêu cầu", color: "var(--chart-1)" } } satisfies ChartConfig;

/** Xu hướng theo ngày: một vùng một màu. `data[].date` dạng YYYY-MM-DD. */
export function AreaTrend({ data }: { data: { date: string; count: number }[] }) {
  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-56 w-full">
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={(d: string) => d.slice(5).split("-").reverse().join("/")}
        />
        <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              indicator="line"
              labelFormatter={(d) => String(d).split("-").reverse().join("/")}
            />
          }
        />
        <Area dataKey="count" type="monotone" stroke="var(--color-count)" fill="var(--color-count)" fillOpacity={0.12} />
      </AreaChart>
    </ChartContainer>
  );
}
