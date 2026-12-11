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
  hasProjectFilter,
  projectListHref,
  type ProjectListParams,
} from "../../application/projectList";

const ALL = "all";
const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

type Option = { value: string; label: string };

export interface ProjectFilterOptions {
  types: Option[];
  groups: Option[];
  categories: Option[];
  lines: Option[];
  services: Option[];
}

/**
 * Thanh lọc dự án: trạng thái (`ToggleGroup`, kèm số đếm), tìm tên, rồi các ô chọn
 * (loại hình, nhóm, danh mục, mức độ, tình trạng, mảng dịch vụ, dịch vụ). Mọi thay đổi ghi lên URL.
 */
export function ProjectFilters({
  params,
  counts,
  options,
}: {
  params: ProjectListParams;
  counts: { all: number; shown: number; hidden: number };
  options: ProjectFilterOptions;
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
        router.replace(projectListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const go = (patch: Partial<ProjectListParams>) =>
    startTransition(() => router.push(projectListHref(params, patch), { scroll: false }));

  const pills = [
    { value: ALL, label: "Tất cả", count: counts.all },
    { value: "shown", label: "Đang hiển thị", count: counts.shown },
    { value: "hidden", label: "Đang ẩn", count: counts.hidden },
  ];

  const select = (
    label: string,
    allLabel: string,
    items: Option[],
    value: string,
    onChange: (v: string | null) => void,
    className?: string,
  ) => (
    <FilterSelect
      label={label}
      items={[{ value: ALL, label: allLabel }, ...items]}
      value={value || ALL}
      onChange={(v) => onChange(v === ALL ? null : v)}
      mobile={mobile}
      className={className ?? "@xl:w-44"}
    />
  );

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

      <div role="search">
        <InputGroup className="@xl:max-w-80">
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm tên dự án"
            aria-label="Tìm dự án theo tên hoặc đường dẫn"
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

      <div className="grid grid-cols-1 gap-2 @xl:flex @xl:flex-wrap @xl:items-center">
        {select("Loại hình công trình", "Mọi loại hình", options.types, params.type, (v) =>
          go({ type: v ?? "" }),
        )}
        {select("Nhóm danh mục", "Mọi nhóm danh mục", options.groups, params.group, (v) =>
          go({ group: v ?? "" }),
        )}
        {select("Danh mục", "Mọi danh mục", options.categories, params.category, (v) =>
          go({ category: v ?? "" }),
        )}
        {select("Mảng dịch vụ", "Mọi mảng dịch vụ", options.lines, params.line, (v) =>
          go({ line: v ?? "" }),
        )}
        {select("Dịch vụ thực hiện", "Mọi dịch vụ", options.services, params.service, (v) =>
          go({ service: v ?? "" }),
        )}
        {select(
          "Mức độ",
          "Mọi mức độ",
          [{ value: "featured", label: "Nổi bật" }],
          params.featured ? "featured" : "",
          (v) => go({ featured: v === "featured" }),
          "@xl:w-36",
        )}
        {select(
          "Tình trạng thiết bị",
          "Mọi tình trạng",
          [
            { value: "new", label: "Mới" },
            { value: "used", label: "Cũ" },
          ],
          params.condition ?? "",
          (v) => go({ condition: (v as "new" | "used" | null) ?? null }),
          "@xl:w-36",
        )}
        {hasProjectFilter(params) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/admin/projects", { scroll: false })}
            className={FOCUS}
          >
            Bỏ mọi bộ lọc
          </Button>
        )}
      </div>
    </div>
  );
}
