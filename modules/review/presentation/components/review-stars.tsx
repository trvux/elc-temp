import { StarIcon } from "lucide-react";

/** Số sao bằng chữ mono kèm một icon Star (Lucide): "4/5". Chữ thay thế đọc to cho trình đọc màn hình. */
export function ReviewStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums" role="img" aria-label={`${rating} trên 5 sao`}>
      <StarIcon className="size-3.5" aria-hidden />
      {rating}/5
    </span>
  );
}
