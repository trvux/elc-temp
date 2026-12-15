import Image from "next/image";

import { ArticlePage } from "./article-page";
import type { ArticleImage } from "./types";

/** Chi tiết một cơ sở (giao diện mới): tên (h1), ảnh, danh sách liên hệ (dl), bản đồ nhúng, mô tả. Dùng khung ArticlePage. */
export function BranchDetailRex({
  name,
  nameAlign,
  image,
  address,
  phone,
  email,
  mapSrc,
  description,
}: {
  name: string;
  nameAlign?: "left" | "center" | "right" | null;
  image?: ArticleImage;
  address?: string;
  phone?: string;
  email?: string;
  mapSrc?: string;
  description: React.ReactNode;
}) {
  const tel = phone?.replace(/\s/g, "");
  const rows: { key: string; value: React.ReactNode }[] = [];
  if (address) rows.push({ key: "Địa chỉ", value: <span>{address}</span> });
  if (tel) rows.push({ key: "Điện thoại", value: <a href={`tel:${tel}`} className="font-mono tabular-nums hover:underline">{phone}</a> });
  if (email) rows.push({ key: "Email", value: <a href={`mailto:${email}`} className="hover:underline">{email}</a> });

  return (
    <ArticlePage
      back={{ href: "/thong-tin", label: "Thông tin" }}
      crumbs={[{ label: "Thông tin", href: "/thong-tin" }, { label: name }]}
      title={name}
      titleAlign={nameAlign}
      body={
        <div className="flex flex-col gap-8">
          {image && (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <Image src={image.src} alt={image.alt} fill priority sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
            </div>
          )}
          {rows.length > 0 && (
            <dl className="flex flex-col gap-4">
              {rows.map((r) => (
                <div key={r.key} className="flex flex-col gap-1">
                  <dt className="font-mono text-xs text-muted-foreground uppercase">{r.key}</dt>
                  <dd className="text-base break-words">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {mapSrc && (
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <iframe title={`Bản đồ ${name}`} src={mapSrc} className="size-full border-0" allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          )}
          {description}
        </div>
      }
    />
  );
}
