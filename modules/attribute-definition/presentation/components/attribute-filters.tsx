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

import {
  attributeListHref,
  GLOBAL_CATEGORY,
  type AttributeListParams,
} from "../../application/attributeList";

const ALL = "all";

/** Thanh lọc thuộc tính: tìm và danh mục. Mọi thay đổi ghi lên URL. */
export function AttributeFilters({
  params,
  categories,
}: {
  params: AttributeListParams;
  categories: { id: string; name: string }[];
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
        router.replace(attributeListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const categoryItems = [
    { value: ALL, label: "Mọi thuộc tính" },
    { value: GLOBAL_CATEGORY, label: "Chung" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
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
          placeholder="Tìm tên, mã, nhóm"
          aria-label="Tìm thuộc tính theo tên, mã hoặc nhóm hiển thị"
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
          label="Danh mục"
          items={categoryItems}
          value={params.categoryId ?? ALL}
          onChange={(v) =>
            startTransition(() =>
              router.push(attributeListHref(params, { categoryId: v === ALL ? null : v }), {
                scroll: false,
              }),
            )
          }
          mobile={mobile}
          className="@xl:w-56"
        />
      </div>
    </div>
  );
}
