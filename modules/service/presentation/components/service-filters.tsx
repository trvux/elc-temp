"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Button } from "@/shared/components/rex/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/components/rex/ui/input-group";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";
import { useIsMobile } from "@/shared/hooks/use-mobile";

import {
  hasServiceFilter,
  serviceListHref,
  type ServiceListParams,
} from "../../application/serviceList";
import { SERVICE_LINE_ORDER, SERVICE_LINES, type ServiceLine } from "../../domain/line";

const ALL = "all";
const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/** Thanh lọc dịch vụ: trạng thái (kèm số đếm), ô tìm và mảng dịch vụ. Mọi thay đổi ghi lên URL. */
export function ServiceFilters({
  params,
  counts,
}: {
  params: ServiceListParams;
  counts: { all: number; shown: number; hidden: number };
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  // URL đổi từ nơi khác (⌘K, Back, bỏ lọc) thì ô tìm theo.
  const [syncedQ, setSyncedQ] = useState(params.q);
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    setQ(params.q);
  }

  useEffect(() => {
    const term = q.trim();
    if (term === params.q) return;
    const t = setTimeout(() => {
      startTransition(() =>
        router.replace(serviceListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const go = (patch: Partial<ServiceListParams>) =>
    startTransition(() => router.push(serviceListHref(params, patch), { scroll: false }));

  const pills = [
    { value: ALL, label: "Tất cả", count: counts.all },
    { value: "shown", label: "Đang hiển thị", count: counts.shown },
    { value: "hidden", label: "Đang ẩn", count: counts.hidden },
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo trạng thái"
        value={[params.status ?? ALL]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
          go({ status: v[0] === ALL ? null : (v[0] as "shown" | "hidden") });
        }}
        spacing={2}
        className="flex-wrap"
      >
        {pills.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            size="sm"
            className={`h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground ${FOCUS}`}
          >
            {o.label}
            <span className="font-mono text-xs tabular-nums opacity-60">{o.count}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-1 gap-2 @xl:flex @xl:flex-wrap @xl:items-center">
        <div role="search" className="@xl:w-80">
          <InputGroup>
            <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
            <InputGroupInput
              type="search"
              inputMode="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm tên dịch vụ"
              aria-label="Tìm dịch vụ theo tên hoặc đường dẫn"
            />
            {q && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label="Xoá từ khoá" onClick={() => setQ("")}>
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
        <FilterSelect
          label="Mảng dịch vụ"
          items={[
            { value: ALL, label: "Mọi mảng dịch vụ" },
            ...SERVICE_LINE_ORDER.map((l) => ({ value: l, label: SERVICE_LINES[l].label })),
          ]}
          value={params.line ?? ALL}
          onChange={(v) => go({ line: v === ALL ? null : (v as ServiceLine) })}
          mobile={mobile}
          className="@xl:w-52"
        />
        {hasServiceFilter(params) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/admin/services", { scroll: false })}
            className={FOCUS}
          >
            Bỏ mọi bộ lọc
          </Button>
        )}
      </div>
    </div>
  );
}
