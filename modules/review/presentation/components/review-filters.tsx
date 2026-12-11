"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/shared/components/rex/ui/input-group";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";

import { reviewListHref, type ReviewListParams, type ReviewListView } from "../../application/reviewList";

const ALL = "all";
const CHIP =
  "h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Thanh lọc đánh giá: chip Tất cả · 1–2 sao · Đang ẩn (kèm số đếm), ô tìm tên khách/sản phẩm.
 * Mọi thay đổi ghi lên URL; gõ tìm dùng `replace`.
 */
export function ReviewFilters({ params, counts }: { params: ReviewListParams; counts: ReviewListView["counts"] }) {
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
    const t = setTimeout(() => startTransition(() => router.replace(reviewListHref(params, { q: term }), { scroll: false })), 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  // Một nhóm chip: "Đang ẩn" và "1–2 sao" loại trừ nhau trong giao diện cho gọn.
  const current = params.stars === "low" ? "low" : params.visibility === "hidden" ? "hidden" : ALL;
  const options = [
    { value: ALL, label: "Tất cả", count: counts.all },
    { value: "low", label: "1–2 sao", count: counts.low },
    { value: "hidden", label: "Đã ẩn", count: counts.hidden },
  ];
  const choose = (v: string) =>
    startTransition(() =>
      router.push(
        reviewListHref(params, { stars: v === "low" ? "low" : null, visibility: v === "hidden" ? "hidden" : null }),
        { scroll: false },
      ),
    );

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc đánh giá"
        value={[current]}
        onValueChange={(v: string[]) => v[0] && choose(v[0])}
        spacing={2}
        className="flex-wrap"
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} size="sm" className={CHIP}>
            {o.label}
            <span className="font-mono text-xs tabular-nums opacity-60">{o.count}</span>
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
            placeholder="Tìm tên khách, sản phẩm"
            aria-label="Tìm đánh giá theo tên khách hoặc sản phẩm"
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
