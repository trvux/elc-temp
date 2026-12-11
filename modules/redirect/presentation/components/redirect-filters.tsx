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

import { type RedirectListParams, redirectListHref } from "../../application/redirectList";
import { type RedirectSource, SOURCE_LABEL } from "../../domain/types";

const ALL = "all";
const SOURCES = Object.keys(SOURCE_LABEL) as RedirectSource[];

/**
 * Thanh lọc Chuyển hướng: nguồn (`ToggleGroup`) và tìm theo đường dẫn hoặc ghi chú (`InputGroup`).
 * Mọi thay đổi ghi lên URL; gõ tìm dùng `replace`. Tìm chạy ở server vì bảng có hàng trăm dòng nhập từ cấu hình cũ.
 */
export function RedirectFilters({ params }: { params: RedirectListParams }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  const [syncedQ, setSyncedQ] = useState(params.q);
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    setQ(params.q);
  }

  useEffect(() => {
    const term = q.trim();
    if (term === params.q) return;
    const t = setTimeout(() => {
      startTransition(() => router.replace(redirectListHref(params, { q: term }), { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo nguồn"
        value={[params.source ?? ALL]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return;
          startTransition(() =>
            router.push(
              redirectListHref(params, { source: v[0] === ALL ? null : (v[0] as RedirectSource) }),
              { scroll: false },
            ),
          );
        }}
        spacing={2}
        className="flex-wrap"
      >
        {[{ value: ALL, label: "Tất cả" }, ...SOURCES.map((s) => ({ value: s as string, label: SOURCE_LABEL[s] }))].map(
          (o) => (
            <ToggleGroupItem
              key={o.value}
              value={o.value}
              size="sm"
              className="h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
            >
              {o.label}
            </ToggleGroupItem>
          ),
        )}
      </ToggleGroup>

      <div role="search" className="@xl:max-w-80">
        <InputGroup>
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm đường dẫn hoặc ghi chú"
            aria-label="Tìm chuyển hướng"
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
