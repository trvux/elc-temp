import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { cn } from "@/shared/lib/utils";

type Neighbour = { title: string; href: string } | null;

/**
 * Chi tiết một dự án, giao diện mới. Chỉ trình bày: SEO, theo dõi lượt xem và dữ liệu do nơi gọi đưa vào.
 * Thứ tự: bài (h1, danh mục, chia sẻ, ảnh bìa, thông tin dự án, nội dung, thư viện ảnh), trước/sau, dự án liên quan, breadcrumb.
 */
export function ProjectDetailRex({
  title,
  titleAlign,
  categoryLabel,
  images,
  facts,
  body,
  prev,
  next,
  share,
  related,
  breadcrumbs,
  children,
}: {
  title: string;
  titleAlign?: string;
  categoryLabel: string;
  images: { url: string; alt?: string | null }[];
  facts: { label: string; value: string }[];
  body: ReactNode;
  prev: Neighbour;
  next: Neighbour;
  share?: ReactNode;
  related?: ReactNode;
  breadcrumbs?: ReactNode;
  children?: ReactNode;
}) {
  const [cover, ...gallery] = images;
  return (
    <main data-surface="marketing" className="flex min-w-0 flex-col gap-1.5 p-1.5">
      {children}
      <article id="project-detail-content" className="flex min-w-0 flex-col gap-1.5">
        <header className="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-6">
          {breadcrumbs}
          <h1
            className={cn(
              "text-balance text-3xl font-normal tracking-tight md:text-5xl",
              titleAlign === "center" && "text-center",
              titleAlign === "right" && "text-right",
            )}
          >
            {title}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs uppercase text-muted-foreground">Danh mục: {categoryLabel}</p>
            {share}
          </div>
          {cover && (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <Image src={cover.url} alt={cover.alt || title} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 1024px" />
            </div>
          )}
        </header>

        {facts.length > 0 && (
          <Pane title="Thông tin dự án">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,12rem)_1fr]">
              {facts.map((r) => (
                <div key={r.label} className="contents">
                  <dt className="text-sm text-muted-foreground">{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          </Pane>
        )}

        <Pane title="Nội dung dự án">
          <div className="mx-auto w-full max-w-2xl">{body}</div>
        </Pane>

        {gallery.length > 0 && (
          <Pane title="Thêm hình ảnh">
            <ul className="flex flex-col gap-4">
              {gallery.map((img, i) => (
                <li key={img.url} className="relative aspect-3/2 w-full overflow-hidden rounded-lg bg-muted">
                  <Image src={img.url} alt={img.alt || `${title} - ảnh ${i + 2}`} fill className="object-contain" sizes="(max-width: 1024px) 100vw, 1024px" />
                </li>
              ))}
            </ul>
          </Pane>
        )}
      </article>

      {(prev || next) && (
        <nav aria-label="Dự án trước và sau" id="project-detail-pager" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {prev && (
            <Link href={prev.href} rel="prev" className="flex min-w-0 items-center gap-3 rounded-xl bg-pane p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span className="flex min-w-0 flex-col">
                <span className="font-mono text-xs uppercase text-muted-foreground">Dự án trước</span>
                <span className="truncate">{prev.title}</span>
              </span>
            </Link>
          )}
          {next && (
            <Link href={next.href} rel="next" className="flex min-w-0 items-center justify-end gap-3 rounded-xl bg-pane p-4 text-right transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:col-start-2">
              <span className="flex min-w-0 flex-col">
                <span className="font-mono text-xs uppercase text-muted-foreground">Dự án tiếp theo</span>
                <span className="truncate">{next.title}</span>
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}

      {related}
    </main>
  );
}
