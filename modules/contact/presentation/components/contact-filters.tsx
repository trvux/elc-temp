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
  contactListHref,
  type ContactListParams,
  type Visibility,
} from "../../application/contactList";
import { CONTACT_TYPES, type ContactType } from "../../domain";

const ALL = "all";
const TYPE_ITEMS = [
  { value: ALL, label: "Mọi loại" },
  ...CONTACT_TYPES.map((t) => ({ value: t.value, label: t.label })),
];

/**
 * Thanh lọc kênh liên hệ: hiện/ẩn trên website (`ToggleGroup`, kèm số đếm), tìm (`InputGroup`),
 * loại kênh (`Select`/`NativeSelect`). Mọi thay đổi ghi lên URL; gõ tìm dùng `replace`.
 */
export function ContactFilters({
  params,
  counts,
}: {
  params: ContactListParams;
  counts: Record<Visibility | "all", number>;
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
        router.replace(contactListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const go = (patch: Partial<ContactListParams>) =>
    startTransition(() => router.push(contactListHref(params, patch), { scroll: false }));

  const options = [
    { value: ALL, label: "Tất cả", count: counts.all },
    { value: "shown", label: "Đang hiện", count: counts.shown },
    { value: "hidden", label: "Đang ẩn", count: counts.hidden },
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo hiện trên website"
        value={[params.visibility ?? ALL]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
          go({ visibility: v[0] === ALL ? null : (v[0] as Visibility) });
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

      <div role="search" className="flex flex-col gap-2 @xl:flex-row @xl:items-center">
        <InputGroup className="@xl:max-w-80">
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm nhãn, số, địa chỉ"
            aria-label="Tìm kênh liên hệ theo nhãn, số điện thoại hoặc địa chỉ"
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
            label="Loại kênh"
            items={TYPE_ITEMS}
            value={params.type ?? ALL}
            onChange={(v) => go({ type: v === ALL ? null : (v as ContactType) })}
            mobile={mobile}
          />
        </div>
      </div>
    </div>
  );
}
