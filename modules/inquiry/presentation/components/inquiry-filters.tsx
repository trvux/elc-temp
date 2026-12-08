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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Spinner } from "@/shared/components/ui/spinner";

import {
  inquiryListHref,
  type InquiryListParams,
  LIST_PERIODS,
} from "../../application/inquiryList";
import { CHANNEL_LABEL, type ContactChannel } from "../../domain";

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

/**
 * Ô tìm (tên, SĐT, email), kênh, kỳ. Mọi thay đổi ghi lên URL (`replace` khi gõ để
 * nút Back không phải lùi từng chữ), trang server đọc lại và lọc.
 */
export function InquiryFilters({ params }: { params: InquiryListParams }) {
  const router = useRouter();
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
    startTransition(() =>
      router.push(inquiryListHref(params, patch), { scroll: false }),
    );

  return (
    <div
      role="search"
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
      aria-busy={pending || undefined}
    >
      <InputGroup className="sm:max-w-80">
        <InputGroupAddon>
          {pending ? <Spinner /> : <SearchIcon aria-hidden />}
        </InputGroupAddon>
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
            <InputGroupButton
              size="icon-xs"
              aria-label="Xoá từ khoá"
              onClick={() => setQ("")}
            >
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Select
          items={CHANNEL_ITEMS}
          value={params.channel ?? ALL}
          onValueChange={(v) =>
            go({ channel: v === ALL ? null : (v as ContactChannel) })
          }
        >
          <SelectTrigger aria-label="Kênh liên hệ" className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CHANNEL_ITEMS.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={PERIOD_ITEMS}
          value={params.days ? String(params.days) : ALL}
          onValueChange={(v) => go({ days: v === ALL ? null : Number(v) })}
        >
          <SelectTrigger aria-label="Khoảng thời gian" className="w-full sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_ITEMS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
