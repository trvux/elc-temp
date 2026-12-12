"use client"

import { useEffect } from "react"

import { formatPrice } from "@/modules/catalog/domain"
import { ProductCards } from "./product-cards"
import { useRecentlyViewed } from "@/shared/hooks/use-recently-viewed"
import { Pane } from "@/shared/components/rex/patterns/pane"

/** Ghi lượt xem này rồi hiện các máy khách đã xem; chưa có thì không vẽ gì. */
export function RecentlyViewed({ productId }: { productId: string }) {
  const { items, trackView } = useRecentlyViewed()
  useEffect(() => {
    trackView(productId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId])
  const others = items.filter((i) => i.id !== productId)
  if (others.length === 0) return null
  return (
    <Pane title="Đã xem gần đây">
      <ProductCards items={others.slice(0, 4).map((i) => ({ id: i.id, slug: i.slug, name: i.name, image: i.image ?? null, price: i.displayPrice ? formatPrice(i.displayPrice) : "Liên hệ báo giá" }))} />
    </Pane>
  )
}
