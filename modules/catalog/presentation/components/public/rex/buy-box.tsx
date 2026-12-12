"use client"

// Ô giá và nút: chọn công suất (sang trang khác) và lựa chọn như điện áp (đổi giá tại chỗ); Zalo giữ đúng hành vi và sự kiện của bản cũ.
import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { toLegacyStockStatusForBadge, VARIANT_STOCK_STATUS, type ProductWithRelations } from "@/modules/catalog/domain"
import { trackContactClick } from "@/modules/inquiry"
import { MonoLabel } from "@/shared/components/rex/patterns/mono-label"
import { SidePanel } from "@/shared/components/rex/patterns/side-panel"
import { Badge } from "@/shared/components/rex/ui/badge"
import { Button, buttonVariants } from "@/shared/components/rex/ui/button"
import { useContacts } from "@/shared/providers/contact-provider"
import { useProductFloating } from "@/shared/providers/product-floating-provider"
import { buildZaloProductMessage, isMobileDevice } from "@/shared/lib/zalo-message"
import { cn } from "@/shared/lib/utils"
import { vnd } from "./money"

const STOCK_LABEL: Record<string, string> = { out_of_stock: "Hết hàng", contact: "Liên hệ", coming_soon: "Sắp về" }

// Hai ô của mức 1: chọn máy (nội dung nhận diện do trang đưa vào, cộng công suất, điện áp) và mua (giá, nút).
// Chung một component vì lựa chọn ở ô trên đổi giá ở ô dưới.
export function BuyBox({ product, children }: { product: ProductWithRelations; children: ReactNode }) {
  const sellable = (product.variants ?? []).filter((v) => v.isStandalone)
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const variant = sellable.find((v) => v.id === selectedId) ?? sellable.find((v) => v.isDefault) ?? sellable[0]
  const price = variant?.displayPrice || 0
  const siblings = product.capacitySiblings ?? []
  const stock = variant && variant.stockStatus !== VARIANT_STOCK_STATUS.IN_STOCK ? toLegacyStockStatusForBadge(variant.stockStatus) : null

  return (
    <>
      <div className="flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6">
      {children}
      {siblings.length > 1 && (
        <nav aria-label="Công suất" className="flex flex-col gap-2">
          <MonoLabel>Đổi công suất</MonoLabel>
          <ul className="flex flex-wrap gap-1">
            {siblings.map((s) => (
              <li key={s.id}>
                <Link href={`/san-pham/${s.slug}`} aria-current={s.isCurrent ? "page" : undefined} className={buttonVariants({ size: "sm", variant: s.isCurrent ? "default" : "secondary" })}>{s.capacityLabel}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {sellable.length > 1 && (product.options ?? []).map((option) => (
        <div key={option.id} role="group" aria-label={option.name} className="flex flex-col gap-2">
          <MonoLabel>{option.name}</MonoLabel>
          <div className="flex flex-wrap gap-1">
            {option.values.map((value) => {
              const match = sellable.find((v) => v.optionValueIds.includes(value.id))
              const on = variant?.optionValueIds.includes(value.id) ?? false
              return (
                <Button key={value.id} type="button" size="sm" variant={on ? "default" : "secondary"} aria-pressed={on} disabled={!match} onClick={() => match && setSelectedId(match.id)}>{value.value}</Button>
              )
            })}
          </div>
          {variant?.sku && <p className="font-mono text-xs wrap-anywhere text-muted-foreground">{variant.sku}</p>}
        </div>
      ))}

      </div>

      <div data-pane="gia" className="flex min-w-0 flex-col justify-center gap-4 rounded-xl bg-card p-6 lg:flex-1">
      <div className="flex flex-col gap-2">
        <MonoLabel>Giá máy</MonoLabel>
        <p className={cn("text-3xl tracking-tight", price > 0 && "font-mono tabular-nums")}>{price > 0 ? vnd(price) : "Liên hệ báo giá"}</p>
        {variant && variant.discountPercent > 0 && (
          <p className="text-sm text-muted-foreground"><del>{vnd(variant.originalPrice)}</del> -{variant.discountPercent}%</p>
        )}
        {stock && <Badge variant="secondary">{STOCK_LABEL[stock] ?? stock}</Badge>}
        {price > 0 ? (
          <dl aria-label="Giá gồm gì" className="flex flex-col gap-1 text-sm">
            {[["Gồm", "máy, VAT"], ["Chưa gồm", "lắp đặt, vật tư, giao hàng"]].map(([term, value]) => (
              <div key={term} className="grid grid-cols-3 gap-3">
                <dt className="min-w-0 text-muted-foreground">{term}</dt>
                <dd className="col-span-2 min-w-0">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Nhắn Zalo để được báo giá đúng với nơi bạn lắp.</p>
        )}
      </div>

      {/* Dưới lg đã có hai nút dính ở đáy, không lặp trong ô. */}
      <div className="hidden gap-2 lg:grid lg:grid-cols-2">
        <ZaloProductButton product={product} price={price} label="Nhắn Zalo hỏi giá lắp" />
        <Link href="/form" prefetch={false} className={buttonVariants({ size: "lg", variant: "secondary" })}>Gửi bản vẽ</Link>
      </div>
      </div>
    </>
  )
}

export function ZaloProductButton({ product, price, label = "Nhắn Zalo", className }: { product: ProductWithRelations; price: number; label?: string; className?: string }) {
  const contacts = useContacts()
  const zalo = contacts.find((c) => c.type === "zalo" && c.isActive) ?? contacts.find((c) => c.type === "zalo")
  const phone = contacts.find((c) => c.type === "phone" && c.isActive)
  const [open, setOpen] = useState(false)
  const tracked = useRef(false)
  const href = zalo?.href ?? "https://zalo.me/0789978898"
  const message = buildZaloProductMessage({ productName: product.name, salePrice: price, productSlug: product.slug })
  const track = () => trackContactClick({ channel: "zalo", leadType: "product", entityId: product.id, entityName: product.name })
  const trackOnce = () => {
    if (tracked.current) return
    tracked.current = true
    track()
  }
  const copy = () => navigator.clipboard.writeText(message)

  return (
    <>
      <a href={href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), className)}
        onClick={(e) => {
          if (isMobileDevice()) {
            // Điện thoại: để liên kết tự mở app Zalo (giữ cử chỉ người dùng), chép tin nhắn chạy kèm.
            copy().catch(() => {})
            toast.success("Đã sao chép thông tin sản phẩm", { description: "Dán vào Zalo để gửi cho tư vấn viên." })
            track()
          } else {
            e.preventDefault()
            tracked.current = false
            setOpen(true)
          }
        }}>
        <Image src="/images/home/brand/zalo.png" alt="" width={16} height={16} unoptimized data-icon="inline-start" />
        {label}
      </a>
      <SidePanel open={open} onOpenChange={setOpen} title="Gửi yêu cầu qua Zalo" description={product.name}>
        <p role="group" aria-label="Nội dung tin nhắn sẽ gửi" className="rounded-lg bg-muted p-4 text-sm whitespace-pre-line wrap-anywhere">{message}</p>
        <Button size="lg" onClick={() => {
          window.open(href, "_blank", "noopener,noreferrer")
          copy().then(() => toast.success("Đã sao chép. Trong Zalo, dán rồi bấm gửi.")).catch(() => toast.error("Không sao chép được, vui lòng chép thủ công."))
          trackOnce()
        }}>Mở Zalo để gửi</Button>
        {phone && (
          <p className="text-center text-sm text-muted-foreground">Hoặc gọi <a href={phone.href} className="text-foreground underline" onClick={() => trackContactClick({ channel: "hotline", leadType: "product", entityId: product.id, entityName: product.name })}>{phone.value}</a></p>
        )}
      </SidePanel>
    </>
  )
}

/** Điện thoại và tablet: hai nút luôn trong tầm tay ở đáy (brief mục 9); ẩn nút nổi của khung public để khỏi chồng nhau. */
export function ProductDock({ product }: { product: ProductWithRelations }) {
  const { setActive } = useProductFloating()
  useEffect(() => {
    setActive(true)
    return () => setActive(false)
  }, [setActive])
  const price = (product.variants ?? []).find((v) => v.isDefault)?.displayPrice || 0
  return (
    <div className="sticky bottom-0 z-raised grid grid-cols-2 gap-2 bg-background p-2 lg:hidden">
      <ZaloProductButton product={product} price={price} />
      <Link href="/form" prefetch={false} className={buttonVariants({ size: "lg", variant: "secondary" })}>Gửi bản vẽ</Link>
    </div>
  )
}
