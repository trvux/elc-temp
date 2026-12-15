import Image from "next/image";
import Link from "next/link";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { PageIntro } from "./page-intro";
import type { ArticleSummary } from "./types";

const DESCRIPTION = "Kiến thức kỹ thuật, hướng dẫn dùng và bảo trì máy lạnh, hệ thống khí tươi từ kỹ sư ELC.";

/** Danh sách tin tức (giao diện mới): đầu trang rồi một pane liệt kê bài, mỗi bài một liên kết (ngày, tiêu đề, tóm tắt, ảnh nhỏ). `<main>` do trang đặt. */
export function NewsHubRex({ items }: { items: ArticleSummary[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <PageIntro title="Tin tức" description={items.length === 0 ? "Chưa có tin tức nào. Bài mới sẽ hiện ở đây." : DESCRIPTION} />
      {items.length > 0 && (
        <Pane title="Bài mới nhất">
          <ul className="flex flex-col">
            {items.map((n, i) => (
              <li key={n.id}>
                <Link
                  href={n.href}
                  prefetch={false}
                  className="group flex items-center justify-between gap-4 rounded-lg p-3 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring md:gap-6"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    {n.dateLabel && (
                      <time dateTime={n.dateISO} className="font-mono text-xs text-muted-foreground uppercase">
                        {n.dateLabel}
                      </time>
                    )}
                    <span className="line-clamp-2 text-base font-normal tracking-tight break-words">{n.title}</span>
                    {n.excerpt && <span className="line-clamp-2 text-sm text-muted-foreground md:line-clamp-3">{n.excerpt}</span>}
                  </span>
                  {n.image && (
                    <span className="relative block aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-40 md:w-56">
                      <Image src={n.image.src} alt={n.image.alt} fill sizes="(max-width: 640px) 96px, (max-width: 768px) 160px, 224px" className="object-cover" priority={i === 0} />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </Pane>
      )}
    </div>
  );
}
