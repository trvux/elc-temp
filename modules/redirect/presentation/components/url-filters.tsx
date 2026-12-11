"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/components/rex/ui/input-group";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";

import { STATUSES, type UrlListParams, type UrlTab, urlListHref } from "../../application/urlList";
import { URL_STATUS_LABEL } from "../../domain/types";

/**
 * Thanh lọc Đường dẫn: trạng thái (`ToggleGroup`, kèm số đếm) và tìm theo đường dẫn (`InputGroup`).
 * Mọi thay đổi ghi lên URL; gõ tìm dùng `replace`. Tìm chạy ở server vì sổ có hàng trăm dòng.
 */
export function UrlFilters({
  params,
  counts,
}: {
  params: UrlListParams;
  counts: Record<UrlTab, number>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  // URL đổi từ nơi khác (Back, bỏ lọc) thì ô tìm theo.
  const [syncedQ, setSyncedQ] = useState(params.q);
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    setQ(params.q);
  }

  useEffect(() => {
    const term = q.trim();
    if (term === params.q) return;
    const t = setTimeout(() => {
      startTransition(() => router.replace(urlListHref(params, { q: term }), { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const options: { value: UrlTab; label: string }[] = [
    { value: "all", label: "Tất cả" },
    ...STATUSES.map((s) => ({ value: s as UrlTab, label: URL_STATUS_LABEL[s] })),
    { value: "noindex", label: "Noindex" },
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo trạng thái"
        value={[params.status]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
          startTransition(() =>
            router.push(urlListHref(params, { status: v[0] as UrlTab }), { scroll: false }),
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
            <span className="font-mono text-xs tabular-nums opacity-60">{counts[o.value]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div role="search" className="@xl:max-w-80">
        <InputGroup>
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo đường dẫn"
            aria-label="Tìm đường dẫn"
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
    </div>
  );
}
