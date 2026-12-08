"use client";

import { cn } from "@/shared/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/shared/components/ui/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

/** Chọn một trong danh sách vừa: `Select` trên máy tính, `NativeSelect` trên điện thoại (luật chon-component). */
export function FilterSelect({
  label,
  items,
  value,
  onChange,
  mobile,
  className,
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  mobile: boolean;
  /** Bề rộng trên máy tính khi nhãn dài (mặc định `@xl:w-36`). */
  className?: string;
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
      <SelectTrigger aria-label={label} className={cn("w-full @xl:w-36", className)}>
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
