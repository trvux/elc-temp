import { cn } from "@/shared/lib/utils";

/** Bộ đếm ký tự: chữ + màu theo mức (gần giới hạn: đậm hơn, vượt: màu cảnh báo). Đọc được không cần màu nhờ chữ "vượt". */
export function CharCounter({ text, max }: { text: string; max: number }) {
  const n = text.normalize("NFC").length;
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        n > max ? "text-destructive" : n >= max * 0.9 ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {n}/{max}
      {n > max && ` (vượt ${n - max})`}
    </span>
  );
}
