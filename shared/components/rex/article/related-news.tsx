import Image from "next/image";
import Link from "next/link";

import { Pane } from "@/shared/components/rex/patterns/pane";
import type { ArticleSummary } from "./types";

/** Bài viết liên quan: lưới thẻ ảnh, ngày, tiêu đề. Rỗng thì không vẽ gì. */
export function RelatedNews({ items }: { items: ArticleSummary[] }) {
  if (items.length === 0) return null;
  return (
    <Pane title="Bài viết liên quan">
      <ul className="grid gap-4 sm:grid-cols-3">
        {items.map((n) => (
          <li key={n.id} className="min-w-0">
            <Link href={n.href} prefetch={false} className="group flex flex-col gap-3 rounded-lg p-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              {n.image && (
                <span className="relative block aspect-video w-full overflow-hidden rounded-lg bg-muted">
                  <Image src={n.image.src} alt={n.image.alt} fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" />
                </span>
              )}
              {n.dateLabel && (
                <time dateTime={n.dateISO} className="font-mono text-xs text-muted-foreground uppercase">
                  {n.dateLabel}
                </time>
              )}
              <span className="line-clamp-2 text-sm font-normal break-words">{n.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Pane>
  );
}
