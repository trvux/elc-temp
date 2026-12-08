"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/shared/components/ui/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Spinner } from "@/shared/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/ui/toggle-group";
import { useIsMobile } from "@/shared/hooks/use-mobile";

import {
  inquiryListHref,
  type InquiryListParams,
  LIST_PERIODS,
} from "../../application/inquiryList";
import {
  CHANNEL_LABEL,
  type ContactChannel,
  INQUIRY_STATUSES,
  type InquiryStatus,
} from "../../domain";

const ALL = "all";
const periodLabel = (d: number) => (d === 365 ? "1 năm" : `${d} ngày`);
const CHANNEL_ITEMS = [
  { value: ALL, label: "Mọi kênh" },
  ...(Object.keys(CHANNEL_LABEL) as ContactChannel[]).map((c) => ({
    value: c,
    label: CHANNEL_LABEL[c],
  })),
];
const PERIOD_ITEMS = [
  { value: ALL, label: "Mọi lúc" },
  ...LIST_PERIODS.map((d) => ({ value: String(d), label: periodLabel(d) })),
];

/** Chọn một trong danh sách vừa: `Select` trên máy tính, `NativeSelect` trên điện thoại (luật chon-component). */
function FilterSelect({
  label,
  items,
  value,
  onChange,
  mobile,
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  mobile: boolean;
}) {
  if (mobile) {
    return (
      <NativeSelect
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full"
      >
        {items.map((it) => (
          <NativeSelectOption key={it.value} value={it.value}>
            {it.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  }
  return (
    <Select items={items} value={value} onValueChange={(v) => v && onChange(String(v))}>
      <SelectTrigger aria-label={label} className="w-full @xl:w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Thanh lọc của Hộp thư yêu cầu: lọc theo trạng thái (`ToggleGroup`, kèm số đếm), tìm
 * (`InputGroup`), kênh và kỳ. Mọi thay đổi ghi lên URL; gõ tìm dùng `replace` để nút Back
 * không phải lùi từng chữ.
 */
export function InquiryFilters({
  params,
  counts,
}: {
  params: InquiryListParams;
  counts: Record<InquiryStatus | "all", number>;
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
        router.replace(inquiryListHref(params, { q: term }), { scroll: false }),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const go = (patch: Partial<InquiryListParams>) =>
    startTransition(() => router.push(inquiryListHref(params, patch), { scroll: false }));

  const statuses = [
    { value: ALL, label: "Tất cả", count: counts.all },
    ...INQUIRY_STATUSES.map((s) => ({ value: s.value, label: s.label, count: counts[s.value] })),
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <div className="-m-1 overflow-x-auto p-1">
        <ToggleGroup
          aria-label="Lọc theo trạng thái"
          value={[params.status ?? ALL]}
          onValueChange={(v: string[]) => {
            if (!v[0]) return; // bấm lại mục đang chọn: giữ nguyên
            go({ status: v[0] === ALL ? null : (v[0] as InquiryStatus) });
          }}
          spacing={1}
        >
          {statuses.map((s) => (
            <ToggleGroupItem
              key={s.value}
              value={s.value}
              size="sm"
              className="rounded-full px-3 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
            >
              {s.label}
              <span className="font-mono text-xs tabular-nums opacity-60">{s.count}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div role="search" className="flex flex-col gap-2 @xl:flex-row @xl:items-center">
        <InputGroup className="@xl:max-w-80">
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm tên, SĐT, email"
            aria-label="Tìm yêu cầu theo tên, số điện thoại hoặc email"
          />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Xoá từ khoá" onClick={() => setQ("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="grid grid-cols-2 gap-2 @xl:flex">
          <FilterSelect
            label="Kênh liên hệ"
            items={CHANNEL_ITEMS}
            value={params.channel ?? ALL}
            onChange={(v) => go({ channel: v === ALL ? null : (v as ContactChannel) })}
            mobile={mobile}
          />
          <FilterSelect
            label="Khoảng thời gian"
            items={PERIOD_ITEMS}
            value={params.days ? String(params.days) : ALL}
            onChange={(v) => go({ days: v === ALL ? null : Number(v) })}
            mobile={mobile}
          />
        </div>
      </div>
    </div>
  );
}
