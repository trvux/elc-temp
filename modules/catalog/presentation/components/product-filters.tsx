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
  productListHref,
  type ProductListParams,
  STATUS_ORDER,
} from "../../application/productList";
import { PRODUCT_STATUS_MAP, type ProductStatus } from "../../domain/constants";

const ALL = "all";

type Option = { value: string; label: string };

/**
 * Thanh lọc sản phẩm: trạng thái (`ToggleGroup`, kèm số đếm), tìm tên/mã model (`InputGroup`),
 * danh mục và thương hiệu (`Select`/`NativeSelect`). Mọi thay đổi ghi lên URL; gõ tìm dùng `replace`.
 * Số đếm null (Go lỗi) thì không hiện số, vẫn lọc được.
 */
export function ProductFilters({
  params,
  counts,
  categories,
  brands,
}: {
  params: ProductListParams;
  counts: Record<ProductStatus | "all", number | null>;
  categories: Option[];
  brands: Option[];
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
        router.replace(productListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const go = (patch: Partial<ProductListParams>) =>
    startTransition(() => router.push(productListHref(params, patch), { scroll: false }));

  const pills = [
    { value: ALL, label: "Tất cả", count: counts.all },
    ...STATUS_ORDER.map((s) => ({ value: s, label: PRODUCT_STATUS_MAP[s], count: counts[s] })),
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo trạng thái"
        value={[params.status ?? ALL]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
          go({ status: v[0] === ALL ? null : (v[0] as ProductStatus) });
        }}
        spacing={2}
        className="flex-wrap"
      >
        {pills.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            size="sm"
            className="h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
          >
            {o.label}
            {o.count !== null && (
              <span className="font-mono text-xs tabular-nums opacity-60">{o.count}</span>
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div role="search" className="flex flex-col gap-2 @xl:flex-row @xl:items-center">
        <InputGroup className="@xl:max-w-80 @xl:min-w-56">
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm tên, mã model"
            aria-label="Tìm sản phẩm theo tên hoặc mã model"
          />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Xoá từ khoá" onClick={() => setQ("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="grid grid-cols-1 gap-2 @xl:flex">
          <FilterSelect
            label="Danh mục"
            items={[{ value: ALL, label: "Mọi danh mục" }, ...categories]}
            value={params.category ?? ALL}
            onChange={(v) => go({ category: v === ALL ? null : v })}
            mobile={mobile}
            className="@xl:w-44 @4xl:w-56"
          />
          <FilterSelect
            label="Thương hiệu"
            items={[{ value: ALL, label: "Mọi thương hiệu" }, ...brands]}
            value={params.brand ?? ALL}
            onChange={(v) => go({ brand: v === ALL ? null : v })}
            mobile={mobile}
            className="@xl:w-40"
          />
        </div>
      </div>
    </div>
  );
}
