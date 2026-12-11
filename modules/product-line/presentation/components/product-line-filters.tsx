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
import { useIsMobile } from "@/shared/hooks/use-mobile";

import { productLineListHref, type ProductLineListParams } from "../../application/productLineList";

const ALL = "all";

/** Thanh lọc dòng sản phẩm: tìm và thương hiệu. Mọi thay đổi ghi lên URL. */
export function ProductLineFilters({
  params,
  brands,
}: {
  params: ProductLineListParams;
  brands: { id: string; name: string }[];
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
        router.replace(productLineListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const brandItems = [
    { value: ALL, label: "Mọi hãng" },
    ...brands.map((b) => ({ value: b.id, label: b.name })),
  ];

  return (
    <div
      role="search"
      className="flex flex-col gap-2 @xl:flex-row @xl:items-center"
      aria-busy={pending || undefined}
    >
      <InputGroup className="@xl:max-w-80">
        <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
        <InputGroupInput
          type="search"
          inputMode="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm tên, mã, tiền tố"
          aria-label="Tìm dòng sản phẩm theo tên, mã dòng hoặc tiền tố MPN"
        />
        {q && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Xoá từ khoá" onClick={() => setQ("")}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      <div className="grid grid-cols-1 @xl:flex">
        <FilterSelect
          label="Thương hiệu"
          items={brandItems}
          value={params.brandId ?? ALL}
          onChange={(v) =>
            startTransition(() =>
              router.push(productLineListHref(params, { brandId: v === ALL ? null : v }), {
                scroll: false,
              }),
            )
          }
          mobile={mobile}
        />
      </div>
    </div>
  );
}
