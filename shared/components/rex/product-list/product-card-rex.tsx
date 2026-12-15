import Image from "next/image";
import Link from "next/link";

import type { ProductWithRelations } from "@/modules/catalog/domain";
import { vnd } from "@/modules/catalog/presentation/components/public/rex/money";

/**
 * Thẻ sản phẩm trong danh sách (FE mới): ảnh, tên là liên kết phủ cả thẻ (h3), giá mono hoặc "Liên hệ báo giá".
 * GAP: chưa có pattern ProductCard trong patterns/ (brief IA ghi "đang ở PR #143"); dựng riêng cho lane trên token.
 */
export function ProductCardRex({ product, priority = false }: { product: ProductWithRelations; priority?: boolean }) {
  const image = product.images?.[0];
  const price = product.displayPrice && product.displayPrice > 0 ? vnd(product.displayPrice) : "Liên hệ báo giá";
  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3 rounded-lg bg-background p-3">
      <div className="relative aspect-4/3 w-full overflow-hidden rounded-md bg-white">
        {image && <Image src={image.url} alt={image.alt || product.name} fill priority={priority} sizes="(min-width: 64rem) 20vw, (min-width: 40rem) 33vw, 50vw" className="object-contain" />}
      </div>
      <h3 className="text-sm font-normal tracking-tight">
        <Link href={`/san-pham/${product.slug}`} prefetch={false} className="transition-colors group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-ring">
          {product.name}
        </Link>
      </h3>
      <p className="mt-auto font-mono text-xs text-muted-foreground">{price}</p>
    </article>
  );
}
