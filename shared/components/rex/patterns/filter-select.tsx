"use client";

import { cn } from "@/shared/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/rex/ui/select";

/** Viền focus chung của mọi control (tím 2px, cách 2px), thay vòng mờ mặc định của shadcn. */
const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/** `NativeSelect` gắn class vào khung bọc, nên viền đi theo `<select>` bên trong. */
const FOCUS_WITHIN =
  "has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-solid has-[select:focus-visible]:outline-focus";

/** Chọn một trong danh sách vừa: `Select` trên máy tính, `NativeSelect` trên điện thoại (luật chon-component). */
export function FilterSelect({
  id,
  label,
  items,
  value,
  onChange,
  mobile,
  className,
  placeholder,
  invalid,
}: {
  /** Có khi đi cùng `FieldLabel htmlFor` (form); khi đó `label` vẫn là tên đọc màn hình. */
  id?: string;
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  mobile: boolean;
  /** Bề rộng trên máy tính khi nhãn dài (mặc định `@xl:w-36`). */
  className?: string;
  /**
   * Chữ khi chưa chọn (form bắt buộc chọn). Ô chọn gốc của điện thoại không có giá trị khớp thì
   * tự hiện mục đầu tiên dù form vẫn rỗng, nên có placeholder thì thêm một dòng trống không chọn lại được.
   */
  placeholder?: string;
  /** Ô đang lỗi (viền đỏ, đọc màn hình báo "không hợp lệ"). */
  invalid?: boolean;
}) {
  if (mobile) {
    return (
      <NativeSelect
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn("w-full rounded-md", FOCUS_WITHIN, className)}
      >
        {placeholder && (
          <NativeSelectOption value="" disabled>
            {placeholder}
          </NativeSelectOption>
        )}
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
      <SelectTrigger
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn("w-full @xl:w-36", FOCUS, className)}
      >
        <SelectValue placeholder={placeholder} />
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
