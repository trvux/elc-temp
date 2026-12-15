import Image from "next/image";
import Link from "next/link";

import { LinkList } from "@/shared/components/rex/patterns/link-list";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { PageIntro } from "./page-intro";
import type { ArticleImage } from "./types";

export interface InfoBranch {
  id: string;
  slug: string;
  name: string;
  address?: string;
  phone?: string;
  image?: ArticleImage;
}

/** Trang Thông tin (giao diện mới): chính sách là danh sách liên kết, cơ sở là danh sách có địa chỉ, điện thoại, Zalo. Mỗi cơ sở có id = slug để cuộn tới. */
export function InfoHubRex({ pages, branches }: { pages: { id: string; href: string; label: string }[]; branches: InfoBranch[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <PageIntro title="Thông tin về ELC" description="Chính sách thương mại, dịch vụ và địa chỉ các cơ sở của ELC." />
      <Pane title="Giới thiệu và chính sách">
        {pages.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có thông tin nào. Nội dung mới sẽ hiện ở đây.</p> : <LinkList label="Giới thiệu và chính sách" items={pages.map((p) => ({ href: p.href, label: p.label }))} />}
      </Pane>
      <Pane title="Cơ sở" description="Nơi trưng bày và trạm dịch vụ của ELC.">
        {branches.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có cơ sở nào. Cơ sở mới sẽ hiện ở đây.</p>
        ) : (
          <ul className="flex flex-col">
            {branches.map((b) => {
              const tel = b.phone?.replace(/\s/g, "");
              return (
                <li key={b.id} id={b.slug} className="flex items-center justify-between gap-4 rounded-lg p-3 md:gap-6">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Link href={`/thong-tin/${b.slug}`} prefetch={false} className="w-fit rounded-lg text-base tracking-tight break-words hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                      {b.name}
                    </Link>
                    {b.address && <p className="text-sm text-muted-foreground">{b.address}</p>}
                    {tel && (
                      <p className="flex flex-wrap gap-x-4 text-sm">
                        <a href={`tel:${tel}`} className="font-mono tabular-nums hover:underline">
                          {b.phone}
                        </a>
                        <a href={`https://zalo.me/${tel}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground hover:underline">
                          Nhắn Zalo
                        </a>
                      </p>
                    )}
                  </div>
                  {b.image && (
                    <Link href={`/thong-tin/${b.slug}`} prefetch={false} aria-hidden="true" tabIndex={-1} className="relative block aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-40 md:w-56">
                      <Image src={b.image.src} alt="" fill sizes="(max-width: 640px) 96px, (max-width: 768px) 160px, 224px" className="object-cover" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Pane>
    </div>
  );
}
