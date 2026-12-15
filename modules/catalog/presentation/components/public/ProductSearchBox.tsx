"use client";

import { Button } from "@/shared/components/ui/button";
import { ButtonGroup } from "@/shared/components/ui/button-group";
import { Input } from "@/shared/components/ui/input";
import { useFilterTransition } from "@/shared/providers/filter-transition-provider";
import { markSearchIntent } from "@/modules/event/domain/search-intent";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function ProductSearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { startTransition } = useFilterTransition();

  const currentSearch = searchParams.get("search") ?? "";
  const [value, setValue] = useState(currentSearch);

  // Đồng bộ ô nhập khi URL đổi (nút Quay lại, xoá bộ lọc): đặt lại ngay trong lúc render, không qua effect.
  const [syncedSearch, setSyncedSearch] = useState(currentSearch);
  if (syncedSearch !== currentSearch) {
    setSyncedSearch(currentSearch);
    setValue(currentSearch);
  }

  const push = (next: string) => {
    if (next.trim()) markSearchIntent(next);
    const sParams = new URLSearchParams(searchParams.toString());
    sParams.delete("page");
    if (next) sParams.set("search", next);
    else sParams.delete("search");
    startTransition(() => {
      router.push(`${pathname}?${sParams.toString()}`, { scroll: false });
      router.refresh();
    });
  };

  const handleSearch = () => push(value);

  return (
    <form
      role="search"
      aria-label="Tìm sản phẩm"
      className="w-full sm:max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        handleSearch();
      }}
    >
      <ButtonGroup className="w-full">
        <Input
          name="search"
          aria-label="Tìm sản phẩm trong danh mục này"
          placeholder="Tìm sản phẩm trong danh mục này..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" variant="outline" aria-label="Tìm kiếm">
          <MagnifyingGlass aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </form>
  );
}
