"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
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
  categoryListHref,
  type CategoryListParams,
  type CategoryShow,
  NO_GROUP,
} from "../../application/categoryList";

/** Thanh lọc danh mục: tất cả/nổi bật/đang ẩn (kèm số đếm), ô tìm và nhóm. Mọi thay đổi ghi lên URL. */
export function CategoryFilters({
  params,
  counts,
  groups,
}: {
  params: CategoryListParams;
  counts: Record<CategoryShow, number>;
  groups: { value: string; label: string }[];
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
        router.replace(categoryListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const options = [
    { value: "all", label: "Tất cả", count: counts.all },
    { value: "featured", label: "Nổi bật", count: counts.featured },
    { value: "hidden", label: "Đang ẩn", count: counts.hidden },
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc danh mục"
        value={[params.show]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
          startTransition(() =>
            router.push(categoryListHref(params, { show: v[0] as CategoryShow }), {
              scroll: false,
            }),
          );
        }}
        spacing={2}
        className="flex-wrap"
      >
        {options.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            size="sm"
            className="h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
          >
            {o.label}
            <span className="font-mono text-xs tabular-nums opacity-60">{o.count}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="flex flex-col gap-3 @xl:flex-row">
      <div role="search" className="min-w-0 @xl:w-80">
        <InputGroup>
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm tên danh mục"
            aria-label="Tìm danh mục theo tên hoặc đường dẫn"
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
          label="Lọc theo nhóm danh mục"
          mobile={mobile}
          className="@xl:w-52"
          value={params.group || "all"}
          onChange={(v) =>
            startTransition(() =>
              router.push(categoryListHref(params, { group: v === "all" ? "" : v }), {
                scroll: false,
              }),
            )
          }
          items={[
            { value: "all", label: "Mọi nhóm" },
            ...groups,
            { value: NO_GROUP, label: "Chưa có nhóm" },
          ]}
        />
      </div>
    </div>
  );
}
