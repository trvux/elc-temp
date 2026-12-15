import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { cn } from "@/shared/lib/utils";
import { Crumbs } from "./crumbs";
import type { Crumb } from "./types";

/**
 * Bài viết và trang tĩnh (giao diện mới): đường dẫn, một pane chứa tiêu đề h1 và thân bài trong `<article>`, rồi phần phụ (hỏi đáp, bài liên quan...).
 * Thân bài (`body`) do trang dựng sẵn từ nội dung rich-text. `<main>` do trang đặt.
 */
export function ArticlePage({
  back,
  crumbs,
  title,
  titleAlign,
  dateISO,
  dateLabel,
  share,
  body,
  extras,
}: {
  back: { href: string; label: string };
  crumbs: Crumb[];
  title: string;
  titleAlign?: "left" | "center" | "right" | null;
  dateISO?: string;
  dateLabel?: string;
  share?: React.ReactNode;
  body: React.ReactNode;
  extras?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Crumbs items={crumbs} />
      <article className="flex min-w-0 flex-col gap-8 rounded-xl bg-card p-6 md:p-10">
        <header className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4">
          <Link href={back.href} prefetch={false} className="inline-flex w-fit items-center gap-2 rounded-lg text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {back.label}
          </Link>
          {(dateLabel || share) && (
            <div className="flex items-center justify-between gap-3">
              {dateLabel ? (
                <time dateTime={dateISO} className="font-mono text-xs text-muted-foreground uppercase">
                  {dateLabel}
                </time>
              ) : (
                <span />
              )}
              {share}
            </div>
          )}
          <h1
            className={cn(
              "w-full text-3xl font-normal tracking-tight text-balance break-words md:text-5xl",
              titleAlign === "center" && "text-center",
              titleAlign === "right" && "text-right",
            )}
          >
            {title}
          </h1>
        </header>
        <div className="mx-auto w-full max-w-2xl min-w-0 break-words">{body}</div>
      </article>
      {extras}
    </div>
  );
}
